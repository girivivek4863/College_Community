export interface DepartmentItem {
  id: string;
  name: string;
  courseCount?: number;
  createdAt?: string;
}

export interface CourseItem {
  id: string;
  name: string;
  departmentId: string;
  semesterCount?: number;
  createdAt?: string;
}

export interface SemesterItem {
  id: string;
  name: string;
  number?: number;
  courseId: string;
  sectionCount?: number;
  createdAt?: string;
}

export interface SectionItem {
  id: string;
  name: string;
  semesterId: string;
  createdAt?: string;
}

export interface AcademicTreeSection {
  id: string;
  name: string;
}

export interface AcademicTreeSemester {
  id: string;
  name: string;
  number?: number;
  sections: AcademicTreeSection[];
}

export interface AcademicTreeCourse {
  id: string;
  name: string;
  semesters: AcademicTreeSemester[];
}

export interface AcademicTreeDepartment {
  id: string;
  name: string;
  courses: AcademicTreeCourse[];
}

