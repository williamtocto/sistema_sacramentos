import axios, { AxiosError } from 'axios';
import type {
  AvisoMatrimonio,
  Bautizo,
  CertificadoMatrimonioEmitido,
  CertificadoSolteria,
  Comunion,
  ConfiguracionParroquia,
  Confirmacion,
  DashboardResumen,
  Defuncion,
  Matrimonio,
  NotificacionMatrimonio,
  Parroco,
  Persona,
  TipoArancel,
  TipoTramite,
} from '../types/sacramentos';

const BASE_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3000/api';

export const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

export function getApiErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<{ message?: string | string[] }>;
    const msg = axiosErr.response?.data?.message;
    if (Array.isArray(msg)) return msg.join(' · ');
    if (typeof msg === 'string' && msg.trim().length > 0) return msg;
    if (axiosErr.code === 'ERR_NETWORK') {
      return 'No se pudo conectar con el servidor backend (http://localhost:3000).';
    }
  }
  return 'Ocurrió un error inesperado al procesar la solicitud.';
}

export const personasApi = {
  list: (q?: string, limit = 50) =>
    api.get<Persona[]>('/personas', { params: { q, limit } }).then((r) => r.data),
  get: (id: number) => api.get<Persona>(`/personas/${id}`).then((r) => r.data),
  verificarCedula: (cedula: string, excludeId?: number) =>
    api
      .get<{
        valida: boolean;
        disponible: boolean;
        cedulaNormalizada: string | null;
        mensaje?: string;
        personaExistente?: { id: number; apellidos: string; nombres: string; cedula: string };
      }>(`/personas/verificar-cedula/${encodeURIComponent(cedula)}`, {
        params: excludeId ? { excludeId } : undefined,
      })
      .then((r) => r.data),
  create: (payload: Record<string, unknown>) =>
    api.post<Persona>('/personas', payload).then((r) => r.data),
  update: (id: number, payload: Record<string, unknown>) =>
    api.patch<Persona>(`/personas/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/personas/${id}`).then((r) => r.data),
};

export const parrocosApi = {
  list: (params?: { soloActivos?: boolean; q?: string }) =>
    api
      .get<Parroco[]>('/parrocos', {
        params: {
          ...(params?.soloActivos ? { soloActivos: 'true' } : {}),
          ...(params?.q ? { q: params.q } : {}),
        },
      })
      .then((r) => r.data),
  create: (payload: Record<string, unknown>) =>
    api.post<Parroco>('/parrocos', payload).then((r) => r.data),
  update: (id: number, payload: Record<string, unknown>) =>
    api.patch<Parroco>(`/parrocos/${id}`, payload).then((r) => r.data),
  toggleEstado: (id: number, activo: boolean) =>
    api.patch<Parroco>(`/parrocos/${id}/estado`, { activo }).then((r) => r.data),
  remove: (id: number) => api.delete(`/parrocos/${id}`).then((r) => r.data),
};

export const configuracionApi = {
  resumen: () => api.get<DashboardResumen>('/configuracion/resumen').then((r) => r.data),
  getParroquia: () =>
    api.get<ConfiguracionParroquia>('/configuracion/parroquia').then((r) => r.data),
  updateParroquia: (payload: Record<string, unknown>) =>
    api.put<ConfiguracionParroquia>('/configuracion/parroquia', payload).then((r) => r.data),
  listAranceles: (params?: { soloActivos?: boolean; categoria?: TipoTramite }) =>
    api
      .get<TipoArancel[]>('/configuracion/aranceles', {
        params: {
          ...(params?.soloActivos ? { soloActivos: 'true' } : {}),
          ...(params?.categoria ? { categoria: params.categoria } : {}),
        },
      })
      .then((r) => r.data),
  createArancel: (payload: Record<string, unknown>) =>
    api.post<TipoArancel>('/configuracion/aranceles', payload).then((r) => r.data),
  updateArancel: (id: number, payload: Record<string, unknown>) =>
    api.patch<TipoArancel>(`/configuracion/aranceles/${id}`, payload).then((r) => r.data),
  removeArancel: (id: number) =>
    api.delete(`/configuracion/aranceles/${id}`).then((r) => r.data),
};

export const bautizosApi = {
  list: (params?: { q?: string; libro?: string }) =>
    api.get<Bautizo[]>('/bautizos', { params }).then((r) => r.data),
  get: (id: number) => api.get<Bautizo>(`/bautizos/${id}`).then((r) => r.data),
  create: (payload: Record<string, unknown>) =>
    api.post<Bautizo>('/bautizos', payload).then((r) => r.data),
  update: (id: number, payload: Record<string, unknown>) =>
    api.patch<Bautizo>(`/bautizos/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/bautizos/${id}`).then((r) => r.data),
};

export const comunionesApi = {
  list: (params?: { q?: string; libro?: string }) =>
    api.get<Comunion[]>('/comuniones', { params }).then((r) => r.data),
  get: (id: number) => api.get<Comunion>(`/comuniones/${id}`).then((r) => r.data),
  create: (payload: Record<string, unknown>) =>
    api.post<Comunion>('/comuniones', payload).then((r) => r.data),
  update: (id: number, payload: Record<string, unknown>) =>
    api.patch<Comunion>(`/comuniones/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/comuniones/${id}`).then((r) => r.data),
};

export const confirmacionesApi = {
  list: (params?: { q?: string; libro?: string }) =>
    api.get<Confirmacion[]>('/confirmaciones', { params }).then((r) => r.data),
  get: (id: number) => api.get<Confirmacion>(`/confirmaciones/${id}`).then((r) => r.data),
  create: (payload: Record<string, unknown>) =>
    api.post<Confirmacion>('/confirmaciones', payload).then((r) => r.data),
  update: (id: number, payload: Record<string, unknown>) =>
    api.patch<Confirmacion>(`/confirmaciones/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/confirmaciones/${id}`).then((r) => r.data),
};

export const matrimoniosApi = {
  list: (params?: { q?: string; libro?: string }) =>
    api.get<Matrimonio[]>('/matrimonios', { params }).then((r) => r.data),
  get: (id: number) => api.get<Matrimonio>(`/matrimonios/${id}`).then((r) => r.data),
  create: (payload: Record<string, unknown>) =>
    api.post<Matrimonio>('/matrimonios', payload).then((r) => r.data),
  update: (id: number, payload: Record<string, unknown>) =>
    api.patch<Matrimonio>(`/matrimonios/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/matrimonios/${id}`).then((r) => r.data),

  listNotificaciones: (q?: string) =>
    api
      .get<NotificacionMatrimonio[]>('/matrimonios/notificaciones/lista', {
        params: q ? { q } : undefined,
      })
      .then((r) => r.data),
  createNotificacion: (payload: Record<string, unknown>) =>
    api
      .post<NotificacionMatrimonio>('/matrimonios/notificaciones', payload)
      .then((r) => r.data),
  updateNotificacion: (id: number, payload: Record<string, unknown>) =>
    api
      .patch<NotificacionMatrimonio>(`/matrimonios/notificaciones/${id}`, payload)
      .then((r) => r.data),
  removeNotificacion: (id: number) =>
    api.delete(`/matrimonios/notificaciones/${id}`).then((r) => r.data),

  listAvisos: (q?: string) =>
    api
      .get<AvisoMatrimonio[]>('/matrimonios/avisos/lista', {
        params: q ? { q } : undefined,
      })
      .then((r) => r.data),
  createAviso: (payload: Record<string, unknown>) =>
    api.post<AvisoMatrimonio>('/matrimonios/avisos', payload).then((r) => r.data),
  updateAviso: (id: number, payload: Record<string, unknown>) =>
    api.patch<AvisoMatrimonio>(`/matrimonios/avisos/${id}`, payload).then((r) => r.data),
  removeAviso: (id: number) => api.delete(`/matrimonios/avisos/${id}`).then((r) => r.data),
};

export const defuncionesApi = {
  list: (params?: { q?: string; libro?: string }) =>
    api.get<Defuncion[]>('/defunciones', { params }).then((r) => r.data),
  get: (id: number) => api.get<Defuncion>(`/defunciones/${id}`).then((r) => r.data),
  create: (payload: Record<string, unknown>) =>
    api.post<Defuncion>('/defunciones', payload).then((r) => r.data),
  update: (id: number, payload: Record<string, unknown>) =>
    api.patch<Defuncion>(`/defunciones/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/defunciones/${id}`).then((r) => r.data),
};

export const documentosApi = {
  listSolterias: (q?: string) =>
    api
      .get<CertificadoSolteria[]>('/documentos/solterias', {
        params: q ? { q } : undefined,
      })
      .then((r) => r.data),
  createSolteria: (payload: Record<string, unknown>) =>
    api.post<CertificadoSolteria>('/documentos/solterias', payload).then((r) => r.data),
  updateSolteria: (id: number, payload: Record<string, unknown>) =>
    api
      .patch<CertificadoSolteria>(`/documentos/solterias/${id}`, payload)
      .then((r) => r.data),
  removeSolteria: (id: number) =>
    api.delete(`/documentos/solterias/${id}`).then((r) => r.data),

  listCertificadosMatrimonio: (q?: string) =>
    api
      .get<CertificadoMatrimonioEmitido[]>('/documentos/certificados-matrimonio', {
        params: q ? { q } : undefined,
      })
      .then((r) => r.data),
  createCertificadoMatrimonio: (payload: Record<string, unknown>) =>
    api
      .post<CertificadoMatrimonioEmitido>('/documentos/certificados-matrimonio', payload)
      .then((r) => r.data),
  updateCertificadoMatrimonio: (id: number, payload: Record<string, unknown>) =>
    api
      .patch<CertificadoMatrimonioEmitido>(
        `/documentos/certificados-matrimonio/${id}`,
        payload,
      )
      .then((r) => r.data),
  removeCertificadoMatrimonio: (id: number) =>
    api.delete(`/documentos/certificados-matrimonio/${id}`).then((r) => r.data),
};
