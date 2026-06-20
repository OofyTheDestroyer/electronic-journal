import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path'; // Импортируем модуль path для работы с путями
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import lessonRoutes from './routes/lessonRoutes.js';
import journalRoutes from './routes/journalRoutes.js';
import taskRoutes from './routes/taskRoutes.js'; // 1. Импорт роутов задач

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use('/uploads', express.static(path.resolve('uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/journal', journalRoutes);
app.use('/api/tasks', taskRoutes); // 3. Подключение роутов задач

app.get('/', (req, res) => {
    res.send('API Электронного журнала работает успешно!');
});

const startServer = async () => {
    await connectDB();
    app.listen(PORT, () => {
        console.log(`Сервер бэкенда запущен на порту ${PORT}`);
    });
};

startServer();