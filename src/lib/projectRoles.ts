/**
 * Perfis de um projeto, dados por e-mail: projectRoles/{projectId} { editors, taskEditors, updatedAt, updatedBy }
 *
 *   editor   edita a ficha, a capa, os links e as vagas, e também as tarefas
 *   tarefas  cria, edita, move e exclui tarefas do projeto
 *
 * Quem dá os perfis é a diretoria, o líder ou a diretoria responsável. Fica fora do documento do projeto
 * porque ele é lido por todos os membros, e aqui há e-mails. Usa e-mail, e não uid, porque o uid de
 * cadastros feitos pela diretoria pode não ser o da pessoa.
 */
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export type ProjectRole = 'editor' | 'tarefas';
export interface ProjectRoles { editors: string[]; taskEditors: string[] }

export const NO_ROLES: ProjectRoles = { editors: [], taskEditors: [] };
export const ROLE_INFO: Record<ProjectRole, { label: string; can: string }> = {
  tarefas: { label: 'Editor de tarefas', can: 'Cria, edita, exclui e muda o status das tarefas deste projeto.' },
  editor: { label: 'Editor do projeto', can: 'Faz tudo isso e também edita a ficha, a imagem, os links, as vagas e os check-ins.' },
};
export const ROLE_LIMIT = 50;

const clean = (email?: string | null) => (email || '').trim().toLowerCase();

/** Sem permissão para ler quer dizer que a pessoa não tem perfil neste projeto. */
export async function loadProjectRoles(projectId: string): Promise<ProjectRoles> {
  const snap = await getDoc(doc(db, 'projectRoles', projectId));
  return snap.exists() ? { ...NO_ROLES, ...(snap.data() as Partial<ProjectRoles>) } : NO_ROLES;
}

export function roleOf(roles: ProjectRoles, email?: string | null): ProjectRole | null {
  const mine = clean(email);
  if (!mine) return null;
  return roles.editors.includes(mine) ? 'editor' : roles.taskEditors.includes(mine) ? 'tarefas' : null;
}

/** Cada pessoa tem um perfil só. `null` tira o perfil. */
export function withRole(roles: ProjectRoles, email: string, role: ProjectRole | null): ProjectRoles {
  const who = clean(email);
  const editors = roles.editors.filter(e => e !== who);
  const taskEditors = roles.taskEditors.filter(e => e !== who);
  if (role === 'editor') editors.push(who);
  if (role === 'tarefas') taskEditors.push(who);
  return { editors, taskEditors };
}

export const saveProjectRoles = (projectId: string, roles: ProjectRoles, updatedBy: string) =>
  setDoc(doc(db, 'projectRoles', projectId), { ...roles, updatedAt: Date.now(), updatedBy: clean(updatedBy) });
