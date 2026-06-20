import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/authMiddleware.js';
import { connectDB, sql } from '../config/db.js';
export const getTodaySchedule = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { userId, role } = req.user!;

    try {
        const pool = await connectDB();
        let scheduleResult;

        if (role === 'Student') {

            const studentInfo = await pool.request()
                .input('UserID', sql.Int, userId)
                .query('SELECT GroupID FROM Users WHERE UserID = @UserID');

            if (studentInfo.recordset.length === 0 || !studentInfo.recordset[0].GroupID) {
                res.status(404).json({ message: 'Студент не найден или у него не указана группа' });
                return;
            }

            const groupId = studentInfo.recordset[0].GroupID;

            scheduleResult = await pool.request()
                .input('GroupID', sql.Int, groupId)
                .query(`
                    SELECT 
                        l.LessonID, l.Date, l.PairNumber, 
                        t.StartTime, t.EndTime,
                        s.SubjectName, g.GroupName,
                        (u.LastName + ' ' + u.FirstName) AS TeacherName
                    FROM Lessons l
                    INNER JOIN LessonTimings t ON l.PairNumber = t.PairNumber
                    INNER JOIN Subjects s ON l.SubjectID = s.SubjectID
                    INNER JOIN Groups g ON l.GroupID = g.GroupID
                    INNER JOIN Users u ON l.TeacherID = u.UserID -- Напрямую связываем с Users
                    WHERE l.GroupID = @GroupID AND l.Date = CAST(GETDATE() AS DATE)
                    ORDER BY l.PairNumber ASC
                `);
        } else {
 
            scheduleResult = await pool.request()
                .input('UserID', sql.Int, userId)
                .query(`
                    SELECT 
                        l.LessonID, l.Date, l.PairNumber, 
                        t.StartTime, t.EndTime,
                        s.SubjectName, g.GroupName,
                        (u.LastName + ' ' + u.FirstName) AS TeacherName
                    FROM Lessons l
                    INNER JOIN LessonTimings t ON l.PairNumber = t.PairNumber
                    INNER JOIN Subjects s ON l.SubjectID = s.SubjectID
                    INNER JOIN Groups g ON l.GroupID = g.GroupID
                    INNER JOIN Users u ON l.TeacherID = u.UserID -- Напрямую связываем с Users
                    WHERE l.TeacherID = @UserID AND l.Date = CAST(GETDATE() AS DATE)
                    ORDER BY l.PairNumber ASC
                `);
        }

        res.status(200).json({ schedule: scheduleResult.recordset });
    } catch (error) {
        console.error('Ошибка при получении расписания:', error);
        res.status(500).json({ message: 'Ошибка сервера при получении расписания' });
    }
};
export const getTeacherSubjects = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
        const pool = await connectDB();
        const result = await pool.request()
            .input('UserID', sql.Int, req.user!.userId)
            .query(`
                SELECT DISTINCT s.SubjectID, s.SubjectName 
                FROM Lessons l
                INNER JOIN Subjects s ON l.SubjectID = s.SubjectID
                WHERE l.TeacherID = @UserID
            `);
        res.status(200).json(result.recordset);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка при получении предметов' });
    }
};

export const getTeacherGroups = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
        const pool = await connectDB();
        const result = await pool.request()
            .input('UserID', sql.Int, req.user!.userId)
            .query(`
                SELECT DISTINCT g.GroupID, g.GroupName 
                FROM Lessons l
                INNER JOIN Groups g ON l.GroupID = g.GroupID
                WHERE l.TeacherID = @UserID
            `);
        res.status(200).json(result.recordset);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка при получении групп' });
    }
};