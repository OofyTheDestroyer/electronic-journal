import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/authMiddleware.js';
import { connectDB, sql } from '../config/db.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = './uploads/labs/';

        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {

        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

export const upload = multer({ 
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }
});


export const getSubjectTasks = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { subjectId } = req.params;
    try {
        const pool = await connectDB();
        const result = await pool.request()
            .input('SubjectID', sql.Int, subjectId)
            .query('SELECT * FROM Tasks WHERE SubjectID = @SubjectID ORDER BY Deadline ASC');

        res.status(200).json(result.recordset);
    } catch (error) {
        console.error('Ошибка при получении заданий:', error);
        res.status(500).json({ message: 'Ошибка сервера при получении списка лаб' });
    }
};

export const submitLab = async (req: AuthenticatedRequest, res: Response): Promise<void> => {

    const { taskId } = req.params;

    const { studentComment } = req.body;
    const { userId } = req.user!;

    try {
        if (!req.file) {
            res.status(400).json({ message: 'Ошибка: Файл работы не прикреплен' });
            return;
        }

        if (!taskId) {
            res.status(400).json({ message: 'Ошибка: Не передан ID лабораторной работы в URL' });
            return;
        }

        const numericTaskId = Number(taskId);
        const fileUrl = `/uploads/labs/${req.file.filename}`;

        const pool = await connectDB();

        const checkExist = await pool.request()
            .input('TaskID', sql.Int, numericTaskId)
            .input('StudentID', sql.Int, userId)
            .query('SELECT SubmissionID FROM Submissions WHERE TaskID = @TaskID AND StudentID = @StudentID');

        if (checkExist.recordset.length > 0) {
            await pool.request()
                .input('TaskID', sql.Int, numericTaskId)
                .input('StudentID', sql.Int, userId)
                .input('FileUrl', sql.NVarChar, fileUrl)
                .input('StudentComment', sql.NVarChar, studentComment || null)
                .query(`
                    UPDATE Submissions 
                    SET FileUrl = @FileUrl, StudentComment = @StudentComment, Status = 'Pending', Grade = NULL, TeacherComment = NULL, SubmittedAt = GETDATE()
                    WHERE TaskID = @TaskID AND StudentID = @StudentID
                `);
        } else {
            await pool.request()
                .input('TaskID', sql.Int, numericTaskId)
                .input('StudentID', sql.Int, userId)
                .input('FileUrl', sql.NVarChar, fileUrl)
                .input('StudentComment', sql.NVarChar, studentComment || null)
                .query(`
                    INSERT INTO Submissions (TaskID, StudentID, FileUrl, StudentComment, Status)
                    VALUES (@TaskID, @StudentID, @FileUrl, @StudentComment, 'Pending')
                `);
        }

        res.status(201).json({ message: 'Лабораторная работа успешно отправлена на проверку!', fileUrl });
    } catch (error) {
        console.error('Ошибка при сдаче лабораторной:', error);
        res.status(500).json({ message: 'Ошибка при отправке лабы' });
    }
};
export const reviewSubmission = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { submissionId, grade, teacherComment, status } = req.body; // status: 'Checked' или 'Rejected'

    try {

        const numericGrade = Number(grade);
        if (isNaN(numericGrade) || numericGrade < 1 || numericGrade > 5) {
            res.status(400).json({ message: 'Оценка должна быть числом от 1 до 5' });
            return;
        }

        const pool = await connectDB();
        await pool.request()
            .input('SubmissionID', sql.Int, submissionId)
            .input('Grade', sql.Int, numericGrade)
            .input('TeacherComment', sql.NVarChar, teacherComment || null)
            .input('Status', sql.NVarChar, status || 'Checked')
            .query(`
                UPDATE Submissions 
                SET Grade = @Grade, TeacherComment = @TeacherComment, Status = @Status 
                WHERE SubmissionID = @SubmissionID
            `);

        res.status(200).json({ message: 'Результаты проверки успешно сохранены' });
    } catch (error) {
        console.error('Ошибка при проверке работы:', error);
        res.status(500).json({ message: 'Ошибка сервера при сохранении результатов проверки' });
    }
};