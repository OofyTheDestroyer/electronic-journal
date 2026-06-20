import { Response } from 'express';
import { connectDB } from '../config/db.js';
import sql from 'mssql';
import { AuthenticatedRequest } from '../middlewares/authMiddleware.js';

export const getJournalView = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { groupId, subjectId, date } = req.query;

    if (!groupId || !subjectId || !date) {
        res.status(400).json({ message: 'Отсутствуют обязательные параметры: groupId, subjectId, date' });
        return;
    }

    try {
        const pool = await connectDB();
        
        const lessonResult = await pool.request()
            .input('GroupID', sql.Int, Number(groupId))
            .input('SubjectID', sql.Int, Number(subjectId))
            .input('Date', sql.Date, date)
            .query(`
                SELECT LessonID FROM Lessons 
                WHERE GroupID = @GroupID AND SubjectID = @SubjectID AND Date = @Date
            `);

        if (lessonResult.recordset.length === 0) {

            res.status(200).json({ journal: [] });
            return;
        }

        const lessonId = lessonResult.recordset[0].LessonID;

        const result = await pool.request()
            .input('GroupID', sql.Int, Number(groupId))
            .input('LessonID', sql.Int, lessonId)
            .query(`
                SELECT 
                    u.UserID AS StudentID, 
                    u.LastName, 
                    u.FirstName,
                    j.Mark AS Grade, -- Маппим под фронтенд (БД: Mark -> Фронт: Grade)
                    ISNULL(j.IsAbsent, 0) AS IsAbsent, 
                    j.LateMinutes
                FROM Users u
                LEFT JOIN Journal j ON u.UserID = j.StudentID AND j.LessonID = @LessonID
                WHERE u.GroupID = @GroupID AND u.Role = 'Student' AND ISNULL(u.IsExpelled, 0) = 0
                ORDER BY u.LastName ASC, u.FirstName ASC
            `);

        res.status(200).json({ journal: result.recordset });
    } catch (error) {
        console.error('Ошибка при получении ведомости журнала:', error);
        res.status(500).json({ message: 'Ошибка сервера при загрузке журнала' });
    }
};

export const updateMark = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { studentId, subjectId, date, grade, isAbsent, lateMinutes } = req.body;

    if (!studentId || !subjectId || !date) {
        res.status(400).json({ message: 'Неполные данные для сохранения оценки' });
        return;
    }

    try {
        const pool = await connectDB();

        const lessonResult = await pool.request()
            .input('StudentID', sql.Int, studentId)
            .input('SubjectID', sql.Int, subjectId)
            .input('Date', sql.Date, date)
           
            .query(`
                SELECT l.LessonID FROM Lessons l
                INNER JOIN Users u ON l.GroupID = u.GroupID
                WHERE u.UserID = @StudentID AND l.SubjectID = @SubjectID AND l.Date = @Date
            `);

        if (lessonResult.recordset.length === 0) {
            res.status(404).json({ message: 'Не найден соответствующий урок в расписании для выставления оценки' });
            return;
        }

        const lessonId = lessonResult.recordset[0].LessonID;

        const checkExist = await pool.request()
            .input('StudentID', sql.Int, studentId)
            .input('LessonID', sql.Int, lessonId)
            .query(`
                SELECT JournalID FROM Journal 
                WHERE StudentID = @StudentID AND LessonID = @LessonID
            `);

        const isLate = lateMinutes && Number(lateMinutes) > 0 ? 1 : 0;

        if (checkExist.recordset.length > 0) {
          
            await pool.request()
                .input('StudentID', sql.Int, studentId)
                .input('LessonID', sql.Int, lessonId)
                .input('Mark', sql.Int, grade === '' || grade === null ? null : grade)
                .input('IsAbsent', sql.Bit, isAbsent ? 1 : 0)
                .input('IsLate', sql.Bit, isLate)
                .input('LateMinutes', sql.Int, lateMinutes === '' || lateMinutes === null ? null : lateMinutes)
                .query(`
                    UPDATE Journal 
                    SET Mark = @Mark, IsAbsent = @IsAbsent, IsLate = @IsLate, LateMinutes = @LateMinutes
                    WHERE StudentID = @StudentID AND LessonID = @LessonID
                `);
        } else {

            await pool.request()
                .input('StudentID', sql.Int, studentId)
                .input('LessonID', sql.Int, lessonId)
                .input('Mark', sql.Int, grade === '' || grade === null ? null : grade)
                .input('IsAbsent', sql.Bit, isAbsent ? 1 : 0)
                .input('IsLate', sql.Bit, isLate)
                .input('LateMinutes', sql.Int, lateMinutes === '' || lateMinutes === null ? null : lateMinutes)
                .query(`
                    INSERT INTO Journal (LessonID, StudentID, Mark, IsAbsent, IsLate, LateMinutes)
                    VALUES (@LessonID, @StudentID, @Mark, @IsAbsent, @IsLate, @LateMinutes)
                `);
        }

        res.status(200).json({ message: 'Данные журнала успешно обновлены' });
    } catch (error) {
        console.error('Ошибка при сохранении оценки:', error);
        res.status(500).json({ message: 'Ошибка сервера при сохранении данных' });
    }
};