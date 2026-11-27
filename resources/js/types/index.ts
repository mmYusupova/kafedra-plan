export type UserRole = 'admin' | 'department_head' | 'secretary' | 'teacher' | 'student';
export type LocaleCode = 'uz' | 'ru';

export interface AuthUser {
    id: number;
    name: string;
    email: string | null;
    username: string | null;
    phone: string | null;
    role: UserRole;
    department_id: number | null;
    preferred_lang: LocaleCode;
    telegram_id: number | null;
    department?: {
        id: number;
        name_uz: string;
        name_uz_cyrl: string;
        name_ru: string;
        code: string;
    } | null;
    teacher?: {
        id: number;
        position: string;
        academic_degree: string | null;
        academic_title: string | null;
        specialization: string | null;
    } | null;
    student?: {
        id: number;
        student_code: string;
        course: number;
        group_name: string;
    } | null;
}

export interface SharedProps {
    [key: string]: unknown;
    locale: LocaleCode;
    auth: {
        user: AuthUser | null;
    };
    unreadNotificationsCount: number;
    flash: {
        success?: string | null;
        error?: string | null;
    };
}
