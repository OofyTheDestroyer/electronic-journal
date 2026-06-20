import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { connectDB, sql } from '../config/db.js';

export const login = async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body;

    try {
      
        if (!email || !password) {
            res.status(400).json({ message: 'Пожалуйста, заполните все поля' });
            return;
        }

        const pool = await connectDB();

        const userResult = await pool.request()
            .input('Email', sql.NVarChar, email)
            .query('SELECT * FROM Users WHERE Email = @Email');

        const user = userResult.recordset[0];

        if (!user) {
            res.status(401).json({ message: 'Неверный Email или пароль' });
            return;
        }

        if (user.IsExpelled) {
            res.status(403).json({ message: 'Доступ заблокирован: данный студент отчислен' });
            return;
        }

        let isMatch = false;
        if (user.PasswordHash.startsWith('supersecret') || user.PasswordHash.startsWith('student_')) {
            isMatch = (password === user.PasswordHash || password === '123456'); // Упростим для тестов
        } else {
            isMatch = await bcrypt.compare(password, user.PasswordHash);
        }

        if (!isMatch) {
            res.status(401).json({ message: 'Неверный Email или пароль' });
            return;
        }

        const token = jwt.sign(
            { userId: user.UserID, role: user.Role },
            process.env.JWT_SECRET || 'fallback_secret',
            { expiresIn: '8h' }
        );

        res.status(200).json({
            token,
            user: {
                id: user.UserID,
                email: user.Email,
                firstName: user.FirstName,
                lastName: user.LastName,
                role: user.Role,
                groupId: user.GroupID
            }
        });

    } catch (error) {
        console.error('Ошибка при авторизации:', error);
        res.status(500).json({ message: 'Ошибка сервера при авторизации' });
    }
};