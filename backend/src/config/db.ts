import sql from 'mssql';
import dotenv from 'dotenv';

dotenv.config();

const dbConfig: sql.config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER || 'localhost',
    database: process.env.DB_NAME,
    options: {
        encrypt: false, 
        trustServerCertificate: true 
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

let pool: sql.ConnectionPool;

export const connectDB = async (): Promise<sql.ConnectionPool> => {
    try {
        if (!pool) {
            pool = await sql.connect(dbConfig);
            console.log('=== Успешное подключение к SQL Server ===');
        }
        return pool;
    } catch (error) {
        console.error('Ошибка подключения к базе данных:', error);
        process.exit(1); 
    }
};

export { sql };