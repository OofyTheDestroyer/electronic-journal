import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom'; // Добавили импорт навигации
import api from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';

interface Lesson {
  LessonID: number;
  Date: string;
  PairNumber: number;
  StartTime: string;
  EndTime: string;
  SubjectName: string;
  GroupName: string;
  TeacherName: string;
}

export const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate(); 
  const [schedule, setSchedule] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSchedule = async () => {
      try {
        setLoading(true);
        const response = await api.get('/lessons/today');
        setSchedule(response.data.schedule);
      } catch (err) {
        console.error('Ошибка загрузки расписания:', err);
        setError('Не удалось загрузить расписание на сегодня.');
      } finally {
        setLoading(false);
      }
    };

    fetchSchedule();
  }, []);

  const formatTime = (timeStr: string) => {
    return timeStr.substring(0, 5);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">

      <nav className="bg-slate-900/60 backdrop-blur-md border-b border-white/5 px-6 py-4 flex justify-between items-center sticky top-0 z-50">
        <div>
          <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
            Электронный Журнал
          </h1>
          <p className="text-xs text-slate-400">
            {user?.role === 'Teacher' ? 'Панель Преподавателя' : `Студент группы ${schedule[0]?.GroupName || ''}`}
          </p>
        </div>

        <div className="flex items-center gap-4">
       
          {user?.role === 'Teacher' && (
            <button
              onClick={() => navigate('/journal')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl shadow-lg hover:shadow-blue-500/20 transition duration-200"
            >
              Открыть Журнал Групп
            </button>
          )}

          <div className="text-right">
            <p className="text-sm font-medium text-slate-200">{user?.lastName} {user?.firstName}</p>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
          <button
            onClick={logout}
            className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-sm font-semibold rounded-xl transition duration-200"
          >
            Выйти
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white">Расписание занятий</h2>
          <p className="text-sm text-slate-400">На сегодня: {new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500"></div>
          </div>
        ) : error ? (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-center">
            {error}
          </div>
        ) : schedule.length === 0 ? (
          <div className="p-12 bg-slate-900/40 border border-white/5 rounded-2xl text-center text-slate-400">
            Пар на сегодня нет. Отличный день, чтобы отдохнуть!
          </div>
        ) : (
    
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {schedule.map((lesson) => (
              <div 
                key={lesson.LessonID}
                className="bg-slate-900/50 border border-white/5 hover:border-blue-500/30 rounded-2xl p-6 shadow-xl transition duration-300 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <span className="px-3 py-1 bg-blue-500/10 text-blue-400 text-xs font-bold rounded-lg border border-blue-500/10">
                      {lesson.PairNumber} пара
                    </span>
                    <span className="text-sm font-semibold text-slate-400">
                      {formatTime(lesson.StartTime)} – {formatTime(lesson.EndTime)}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white group-hover:text-blue-400 transition duration-200 line-clamp-2 mb-2">
                    {lesson.SubjectName}
                  </h3>
                </div>

                <div className="mt-6 pt-4 border-t border-white/5 space-y-1 text-sm text-slate-400">
                  <p><span className="text-slate-600">Группа:</span> <strong className="text-slate-300">{lesson.GroupName}</strong></p>
                  <p><span className="text-slate-600">Преподаватель:</span> <span className="text-slate-300 text-xs">{lesson.TeacherName}</span></p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};