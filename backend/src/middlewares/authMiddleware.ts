import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthenticatedRequest extends Request {
    user?: {
        userId: number;
        role: string;
    };
}

export const protect = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    let token ;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
    
            token = req.headers.authorization.split(' ')[1] as string;

            const secret = (process.env.JWT_SECRET || 'fallback_secret') as string;

            const decoded = jwt.verify(token, secret) as any;

            req.user = {
                userId: Number(decoded.userId),
                role: String(decoded.role)
            };

            next();
        } catch (error) {
            console.error('Ошибка верификации токена:', error);
            res.status(401).json({ message: 'Не авторизован: неверный или просроченный токен' });
            return;
        }
    }

    if (!token) {
        res.status(401).json({ message: 'Не авторизован: токен отсутствует' });
    }
};

export const authorize = (...roles: string[]) => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
        if (!req.user || !roles.includes(req.user.role)) {
             res.status(403).json({ 
                message: `Доступ запрещен: ваша роль (${req.user?.role || 'Guest'}) не имеет прав для этого действия` 
            });
             return;
        }
        next();
    };
};