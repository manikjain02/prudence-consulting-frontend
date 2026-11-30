export interface Project {
  _id: string;
  name: string;
  description: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectTask {
  _id: string;
  title?: string;
  name?: string;
  description?: string;
  project_id?: string;
  priority?: string;
  status?: string;
  due_date?: string;
  createdAt?: string;
  updatedAt?: string;
}
