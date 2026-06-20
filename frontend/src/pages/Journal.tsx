import React, { useEffect, useState } from 'react';
import api from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';

interface Subject {
  SubjectID: number;
  SubjectName: string;
}

interface Group {
  GroupID: number;
  GroupName: string;
}

interface StudentRow {
  StudentID: number;
  LastName: string;
  FirstName: string;
  Grade: number | null;
  IsAbsent: boolean;
  LateMinutes: number | null;
}

export const Journal: React.FC = () => {
  const { user } = useAuth();
  
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);

  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null); 

 useEffect(() => {
    const fetchFilters = async () => {
      try {
        const [subjectsRes, groupsRes] = await Promise.all([
          api.get('/lessons/teacher/subjects'),
          api.get('/lessons/teacher/groups')
        ]);
        
        if (subjectsRes.data && Array.isArray(subjectsRes.data)) {
          setSubjects(subjectsRes.data);
        } else if (subjectsRes.data?.subjects) {
          setSubjects(subjectsRes.data.subjects);
        }

        if (groupsRes.data && Array.isArray(groupsRes.data)) {
          setGroups(groupsRes.data);
        } else if (groupsRes.data?.groups) {
          setGroups(groupsRes.data.groups);
        }
        
      } catch (err) {
        console.error('Ошибка инициализации фильтров с сервера:', err);
      }
    };
    if (user?.role === 'Teacher') fetchFilters();
  }, [user]);

  useEffect(() => {
    const loadJournalData = async () => {
      if (!selectedSubject || !selectedGroup) return;
      try {
        setLoading(true);

        const response = await api.get(`/journal/view`, {
          params: {
            groupId: selectedGroup,
            subjectId: selectedSubject,
            date: selectedDate
          }
        });
        setStudents(response.data.journal || []);
      } catch (err) {
        console.error('Ошибка загрузки ведомости:', err);
        // Мок-данные для верстки, если сервер пока не отдал ответ
        setStudents([
          { StudentID: 101, LastName: 'Иванов', FirstName: 'Иван', Grade: null, IsAbsent: false, LateMinutes: null },
          { StudentID: 102, LastName: 'Петров', FirstName: 'Пётр', Grade: 5, IsAbsent: false, LateMinutes: null },
          { StudentID: 103, LastName: 'Сидоров', FirstName: 'Алексей', Grade: null, IsAbsent: true, LateMinutes: null },
        ]);
      } finally {
        setLoading(false);
      }
    };

    loadJournalData();
  }, [selectedSubject, selectedGroup, selectedDate]);

  const handleCellChange = async (studentId: number, fields: Partial<StudentRow>) => {
    setActionLoading(studentId);
    try {

      const currentStudent = students.find(s => s.StudentID === studentId);
      if (!currentStudent) return;

      const payload = {
        studentId,
        subjectId: Number(selectedSubject),
        date: selectedDate,
        grade: fields.Grade !== undefined ? fields.Grade : currentStudent.Grade,
        isAbsent: fields.IsAbsent !== undefined ? fields.IsAbsent : currentStudent.IsAbsent,
        lateMinutes: fields.LateMinutes !== undefined ? fields.LateMinutes : currentStudent.LateMinutes
      };

      await api.post('/journal/mark', payload);

      setStudents(prev => prev.map(s => s.StudentID === studentId ? { ...s, ...fields } : s));
    } catch (err) {
      console.error('Ошибка сохранения оценки:', err);
      alert('Не удалось сохранить изменения на сервере');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-extrabold text-white mb-6 bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
          Управление Журналом Успеваемости
        </h1>

    
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-900/50 border border-white/5 rounded-2xl p-6 mb-8 backdrop-blur-md">
          <div>
            <label className="block text-slate-400 text-xs font-semibold mb-2 uppercase tracking-wider">Предмет</label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950 border border-white/10 rounded-xl text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="">Выберите предмет...</option>
              {subjects.map(s => <option key={s.SubjectID} value={s.SubjectID}>{s.SubjectName}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-slate-400 text-xs font-semibold mb-2 uppercase tracking-wider">Группа</label>
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950 border border-white/10 rounded-xl text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="">Выберите группу...</option>
              {groups.map(g => <option key={g.GroupID} value={g.GroupID}>{g.GroupName}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-slate-400 text-xs font-semibold mb-2 uppercase tracking-wider">Дата занятия</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950 border border-white/10 rounded-xl text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

     
        {!selectedSubject || !selectedGroup ? (
          <div className="text-center py-16 bg-slate-900/20 border border-dashed border-white/10 rounded-2xl text-slate-500">
            Выберите предмет и группу для отображения списка студентов.
          </div>
        ) : loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <div className="bg-slate-900/40 border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/80 border-b border-white/5 text-slate-400 text-sm font-semibold">
                  <th className="p-4">Студент</th>
                  <th className="p-4 text-center w-40">Оценка</th>
                  <th className="p-4 text-center w-36">Посещаемость</th>
                  <th className="p-4 text-center w-44">Опоздание (мин)</th>
                  <th className="p-4 text-center w-16">Статус</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {students.map((student) => (
                  <tr key={student.StudentID} className="hover:bg-white/[0.02] transition duration-150">
                    <td className="p-4 font-medium text-slate-200">
                      {student.LastName} {student.FirstName}
                    </td>
                    
          
                    <td className="p-4 text-center">
                      <select
                        value={student.Grade || ''}
                        disabled={student.IsAbsent}
                        onChange={(e) => handleCellChange(student.StudentID, { Grade: e.target.value ? Number(e.target.value) : null })}
                        className="px-3 py-1.5 bg-slate-950 border border-white/10 rounded-lg text-center font-bold text-blue-400 focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <option value="">—</option>
                        <option value="5" className="text-emerald-400 font-bold">5 (Отл)</option>
                        <option value="4" className="text-blue-400 font-bold">4 (Хор)</option>
                        <option value="3" className="text-amber-400 font-bold">3 (Удов)</option>
                        <option value="2" className="text-red-400 font-bold">2 (Неуд)</option>
                      </select>
                    </td>

                
                    <td className="p-4 text-center">
                      <button
                        onClick={() => {
                          const nextAbsent = !student.IsAbsent;
                          handleCellChange(student.StudentID, { 
                            IsAbsent: nextAbsent, 
                            Grade: nextAbsent ? null : student.Grade, // Если "Н", оценка сбрасывается
                            LateMinutes: nextAbsent ? null : student.LateMinutes 
                          });
                        }}
                        className={`px-4 py-1.5 rounded-lg font-bold border transition duration-200 ${
                          student.IsAbsent 
                            ? 'bg-red-500/20 border-red-500/40 text-red-400' 
                            : 'bg-slate-950 border-white/10 text-slate-400 hover:border-red-500/30 hover:text-red-400'
                        }`}
                      >
                        {student.IsAbsent ? 'Н (Отсутствует)' : 'Присутствует'}
                      </button>
                    </td>

          
                    <td className="p-4 text-center">
                      <input
                        type="number"
                        min="0"
                        max="90"
                        placeholder="0"
                        disabled={student.IsAbsent}
                        value={student.LateMinutes ?? ''}
                        onChange={(e) => {
                          const val = e.target.value ? Number(e.target.value) : null;
                          handleCellChange(student.StudentID, { LateMinutes: val });
                        }}
                        className="w-20 px-2 py-1.5 bg-slate-950 border border-white/10 rounded-lg text-center text-slate-300 focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:opacity-30 disabled:cursor-not-allowed"
                      />
                    </td>

            
                    <td className="p-4 text-center">
                      {actionLoading === student.StudentID ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-400 mx-auto"></div>
                      ) : (
                        <span className="text-emerald-500 text-xs font-semibold">✓</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};