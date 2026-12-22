import React, { useEffect, useRef, useState } from 'react';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Divider,
  Drawer,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  BankOutlined,
  BellOutlined,
  BookOutlined,
  DeleteOutlined,
  DollarOutlined,
  EditOutlined,
  FileTextOutlined,
  HeartOutlined,
  MailOutlined,
  MinusCircleOutlined,
  PlusOutlined,
  PrinterOutlined,
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  configuracionApi,
  getApiErrorMessage,
  matrimoniosApi,
  parrocosApi,
} from '../api/client';
import type {
  AvisoMatrimonio,
  ConfiguracionParroquia,
  Matrimonio,
  NotificacionMatrimonio,
  Parroco,
  RolParticipante,
  TipoArancel,
} from '../types/sacramentos';
import { PersonaPicker } from '../components/PersonaPicker';
import { PagoFormSection } from '../components/PagoFormSection';
import { FichaDetalleModal } from '../components/FichaDetalleModal';
import { CertificadoPreviewModal } from '../components/CertificadoPreviewModal';
import {
  MinistroCelebranteField,
  buildParrocoOptions,
  renderMinistroDetalle,
} from '../components/MinistroCelebranteField';

const { Title, Text } = Typography;

export default function MatrimoniosPage() {
  const [activeTab, setActiveTab] = useState<string>('actas');

  // --- Catálogos compartidos ---
  const [parrocos, setParrocos] = useState<Parroco[]>([]);
  const [aranceles, setAranceles] = useState<TipoArancel[]>([]);
  const [configParroquia, setConfigParroquia] = useState<ConfiguracionParroquia | null>(null);

  // --- Estado Actas ---
  const [actaForm] = Form.useForm();
  const [actas, setActas] = useState<Matrimonio[]>([]);
  const [loadingActas, setLoadingActas] = useState(false);
  const [savingActa, setSavingActa] = useState(false);
  const [searchActa, setSearchActa] = useState('');
  const [libroFilter, setLibroFilter] = useState('');
  const [drawerActaOpen, setDrawerActaOpen] = useState(false);
  const [editingActa, setEditingActa] = useState<Matrimonio | null>(null);
  const [detailActa, setDetailActa] = useState<Matrimonio | null>(null);
  const [certActa, setCertActa] = useState<Matrimonio | null>(null);
  const [incluirPago, setIncluirPago] = useState(true);
  const actaReqId = useRef(0);
  const actaFirst = useRef(true);

  // --- Estado Notificaciones (NOTMAT) ---
  const [notiForm] = Form.useForm();
  const [notificaciones, setNotificaciones] = useState<NotificacionMatrimonio[]>([]);
  const [loadingNotis, setLoadingNotis] = useState(false);
  const [savingNoti, setSavingNoti] = useState(false);
  const [searchNoti, setSearchNoti] = useState('');
  const [modalNotiOpen, setModalNotiOpen] = useState(false);
  const [editingNoti, setEditingNoti] = useState<NotificacionMatrimonio | null>(null);
  const [detailNoti, setDetailNoti] = useState<NotificacionMatrimonio | null>(null);
  const notiReqId = useRef(0);
  const notiFirst = useRef(true);

  // --- Estado Avisos (AVIMAT) ---
  const [avisoForm] = Form.useForm();
  const [avisos, setAvisos] = useState<AvisoMatrimonio[]>([]);
  const [loadingAvisos, setLoadingAvisos] = useState(false);
  const [savingAviso, setSavingAviso] = useState(false);
  const [searchAviso, setSearchAviso] = useState('');
  const [modalAvisoOpen, setModalAvisoOpen] = useState(false);
  const [editingAviso, setEditingAviso] = useState<AvisoMatrimonio | null>(null);
  const [detailAviso, setDetailAviso] = useState<AvisoMatrimonio | null>(null);
  const [certAviso, setCertAviso] = useState<AvisoMatrimonio | null>(null);
  const avisoReqId = useRef(0);
  const avisoFirst = useRef(true);

  // =========================================================================
  // CARGA DE DATOS CON BÚSQUEDA INSTANTÁNEA
  // =========================================================================

  useEffect(() => {
    Promise.all([
      parrocosApi.list({ soloActivos: true }),
      configuracionApi.listAranceles({ soloActivos: true }),
      configuracionApi.getParroquia(),
    ])
      .then(([p, a, c]) => {
        setParrocos(p);
        setAranceles(a);
        setConfigParroquia(c);
      })
      .catch(() => undefined);
  }, []);

  const cargarActas = async (q = searchActa, libro = libroFilter) => {
    const id = ++actaReqId.current;
    setLoadingActas(true);
    try {
      const data = await matrimoniosApi.list({
        ...(q.trim() ? { q: q.trim() } : {}),
        ...(libro.trim() ? { libro: libro.trim() } : {}),
      });
      if (id === actaReqId.current) setActas(data);
    } catch (err) {
      if (id === actaReqId.current) message.error(getApiErrorMessage(err));
    } finally {
      if (id === actaReqId.current) setLoadingActas(false);
    }
  };

  useEffect(() => {
    if (actaFirst.current) {
      actaFirst.current = false;
      cargarActas(searchActa, libroFilter);
      return;
    }
    const t = setTimeout(() => cargarActas(searchActa, libroFilter), 220);
    return () => clearTimeout(t);
  }, [searchActa, libroFilter]);

  const cargarNotificaciones = async (q = searchNoti) => {
    const id = ++notiReqId.current;
    setLoadingNotis(true);
    try {
      const data = await matrimoniosApi.listNotificaciones(q.trim() || undefined);
      if (id === notiReqId.current) setNotificaciones(data);
    } catch (err) {
      if (id === notiReqId.current) message.error(getApiErrorMessage(err));
    } finally {
      if (id === notiReqId.current) setLoadingNotis(false);
    }
  };

  useEffect(() => {
    if (notiFirst.current) {
      notiFirst.current = false;
      cargarNotificaciones(searchNoti);
      return;
    }
    const t = setTimeout(() => cargarNotificaciones(searchNoti), 220);
    return () => clearTimeout(t);
  }, [searchNoti]);

  const cargarAvisos = async (q = searchAviso) => {
    const id = ++avisoReqId.current;
    setLoadingAvisos(true);
    try {
      const data = await matrimoniosApi.listAvisos(q.trim() || undefined);
      if (id === avisoReqId.current) setAvisos(data);
    } catch (err) {
      if (id === avisoReqId.current) message.error(getApiErrorMessage(err));
    } finally {
      if (id === avisoReqId.current) setLoadingAvisos(false);
    }
  };

  useEffect(() => {
    if (avisoFirst.current) {
      avisoFirst.current = false;
      cargarAvisos(searchAviso);
      return;
    }
    const t = setTimeout(() => cargarAvisos(searchAviso), 220);
    return () => clearTimeout(t);
  }, [searchAviso]);

  // =========================================================================
  // CRUD ACTAS DE MATRIMONIO
  // =========================================================================

  const abrirNuevaActa = () => {
    setEditingActa(null);
    setIncluirPago(true);
    actaForm.resetFields();

    const parrocoActual = parrocos.find((p) => p.esParrocoActual) ?? parrocos[0];
    const arancelMat = aranceles.find((a) => a.categoria === 'MATRIMONIO');

    actaForm.setFieldsValue({
      ministroId: parrocoActual?.id,
      parrocoId: parrocoActual?.id,
      participantes: [{ rol: 'TESTIGO' }, { rol: 'TESTIGO' }],
      pago: {
        tipoArancelId: arancelMat?.id,
        estado: 'PAGADO',
        monto: arancelMat ? Number(arancelMat.valor) : 50,
        metodoPago: 'EFECTIVO',
        fechaPago: dayjs(),
      },
    });
    setDrawerActaOpen(true);
  };

  const abrirEditarActa = (record: Matrimonio) => {
    setEditingActa(record);
    setIncluirPago(Boolean(record.pago));
    actaForm.resetFields();

    actaForm.setFieldsValue({
      esposoId: record.esposoId,
      esposaId: record.esposaId,
      libro: record.libro,
      folio: record.folio,
      numeroActa: record.numeroActa,
      rcAnio: record.rcAnio,
      rcTomo: record.rcTomo,
      rcFolio: record.rcFolio,
      rcActa: record.rcActa,
      rcParroquia: record.rcParroquia,
      fechaMatrimonio: record.fechaMatrimonio ? dayjs(record.fechaMatrimonio) : null,
      ministroId: record.ministroId,
      ministroExterno: record.ministroExterno,
      parrocoId: record.parrocoId,
      notaMarginal: record.notaMarginal,
      participantes: record.participantes.map((p) => ({
        personaId: p.personaId,
        rol: p.rol,
      })),
      pago: record.pago
        ? {
            tipoArancelId: record.pago.tipoArancelId,
            estado: record.pago.estado,
            monto: Number(record.pago.monto),
            metodoPago: record.pago.metodoPago || 'EFECTIVO',
            numeroRecibo: record.pago.numeroRecibo,
            fechaPago: record.pago.fechaPago ? dayjs(record.pago.fechaPago) : null,
            motivoExoneracion: record.pago.motivoExoneracion,
          }
        : undefined,
    });
    setDrawerActaOpen(true);
  };

  const handleGuardarActa = async (values: Record<string, any>) => {
    if (!values.esposoId || !values.esposaId) {
      message.error('Debe seleccionar tanto al esposo como a la esposa.');
      return;
    }
    if (values.esposoId === values.esposaId) {
      message.error('El esposo y la esposa no pueden ser la misma persona.');
      return;
    }

    setSavingActa(true);
    try {
      const participantes = (values.participantes || [])
        .filter((p: { personaId?: number }) => Boolean(p?.personaId))
        .map((p: { personaId: number; rol?: RolParticipante }, idx: number) => ({
          personaId: p.personaId,
          rol: p.rol || 'TESTIGO',
          orden: idx + 1,
        }));

      const payload: Record<string, unknown> = {
        esposoId: values.esposoId,
        esposaId: values.esposaId,
        libro: values.libro,
        folio: values.folio,
        numeroActa: values.numeroActa,
        rcAnio: values.rcAnio || null,
        rcTomo: values.rcTomo || null,
        rcFolio: values.rcFolio || null,
        rcActa: values.rcActa || null,
        rcParroquia: values.rcParroquia || null,
        fechaMatrimonio: values.fechaMatrimonio.format('YYYY-MM-DD'),
        ministroId: values.ministroId ?? null,
        ministroExterno: values.ministroId ? null : values.ministroExterno || null,
        parrocoId: values.parrocoId ?? null,
        participantes,
        notaMarginal: values.notaMarginal || null,
        pago:
          incluirPago && values.pago
            ? {
                tipoArancelId: values.pago.tipoArancelId ?? null,
                estado: values.pago.estado,
                monto: Number(values.pago.monto ?? 0),
                metodoPago:
                  values.pago.estado === 'EXONERADO' ? null : values.pago.metodoPago,
                numeroRecibo: values.pago.numeroRecibo || null,
                fechaPago: values.pago.fechaPago
                  ? values.pago.fechaPago.format('YYYY-MM-DD')
                  : null,
                motivoExoneracion: values.pago.motivoExoneracion || null,
              }
            : null,
      };

      if (editingActa) {
        await matrimoniosApi.update(editingActa.id, payload);
        message.success('Acta de Matrimonio actualizada.');
      } else {
        await matrimoniosApi.create(payload);
        message.success('Acta de Matrimonio registrada correctamente.');
      }

      setDrawerActaOpen(false);
      cargarActas();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    } finally {
      setSavingActa(false);
    }
  };

  const handleEliminarActa = async (id: number) => {
    try {
      await matrimoniosApi.remove(id);
      message.success('Acta de Matrimonio eliminada.');
      cargarActas();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    }
  };

  // =========================================================================
  // CRUD NOTIFICACIONES (NOTMAT)
  // =========================================================================

  const abrirNuevaNoti = () => {
    setEditingNoti(null);
    notiForm.resetFields();
    setModalNotiOpen(true);
  };

  const abrirEditarNoti = (record: NotificacionMatrimonio) => {
    setEditingNoti(record);
    notiForm.setFieldsValue({
      contrayente: record.contrayente,
      conyuge: record.conyuge,
      padresTexto: record.padresTexto,
      iglesiaBautizo: record.iglesiaBautizo,
      lugarBautizo: record.lugarBautizo,
      fechaBautizo: record.fechaBautizo ? dayjs(record.fechaBautizo) : null,
      tomo: record.tomo,
      pagina: record.pagina,
      acta: record.acta,
      fechaMatrimonio: record.fechaMatrimonio ? dayjs(record.fechaMatrimonio) : null,
      observaciones: record.observaciones,
    });
    setModalNotiOpen(true);
  };

  const handleGuardarNoti = async (values: Record<string, any>) => {
    setSavingNoti(true);
    try {
      const payload = {
        contrayente: values.contrayente,
        conyuge: values.conyuge,
        padresTexto: values.padresTexto || null,
        iglesiaBautizo: values.iglesiaBautizo || null,
        lugarBautizo: values.lugarBautizo || null,
        fechaBautizo: values.fechaBautizo ? values.fechaBautizo.format('YYYY-MM-DD') : null,
        tomo: values.tomo || null,
        pagina: values.pagina || null,
        acta: values.acta || null,
        fechaMatrimonio: values.fechaMatrimonio
          ? values.fechaMatrimonio.format('YYYY-MM-DD')
          : null,
        observaciones: values.observaciones || null,
      };
      if (editingNoti) {
        await matrimoniosApi.updateNotificacion(editingNoti.id, payload);
        message.success('Notificación actualizada.');
      } else {
        await matrimoniosApi.createNotificacion(payload);
        message.success('Notificación de Matrimonio registrada.');
      }
      setModalNotiOpen(false);
      cargarNotificaciones();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    } finally {
      setSavingNoti(false);
    }
  };

  const handleEliminarNoti = async (id: number) => {
    try {
      await matrimoniosApi.removeNotificacion(id);
      message.success('Notificación eliminada.');
      cargarNotificaciones();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    }
  };

  // =========================================================================
  // CRUD AVISOS (AVIMAT)
  // =========================================================================

  const abrirNuevoAviso = () => {
    setEditingAviso(null);
    avisoForm.resetFields();
    avisoForm.setFieldsValue({
      fechaEmision: dayjs(),
      lugarMatrimonio: 'SAN PEDRO DE SAYAUSÍ',
    });
    setModalAvisoOpen(true);
  };

  const abrirEditarAviso = (record: AvisoMatrimonio) => {
    setEditingAviso(record);
    avisoForm.setFieldsValue({
      parroquiaDestino: record.parroquiaDestino || record.iglesiaBautizo,
      fechaEmision: record.fechaEmision ? dayjs(record.fechaEmision) : dayjs(),
      contrayente: record.contrayente,
      conyuge: record.conyuge,
      padresTexto: record.padresTexto,
      iglesiaBautizo: record.iglesiaBautizo,
      lugarBautizo: record.lugarBautizo,
      fechaBautizo: record.fechaBautizo ? dayjs(record.fechaBautizo) : null,
      tomo: record.tomo,
      folio: record.folio,
      numero: record.numero,
      lugarMatrimonio: record.lugarMatrimonio,
      fechaMatrimonio: record.fechaMatrimonio ? dayjs(record.fechaMatrimonio) : null,
      observaciones: record.observaciones,
    });
    setModalAvisoOpen(true);
  };

  const handleGuardarAviso = async (values: Record<string, any>) => {
    setSavingAviso(true);
    try {
      const payload = {
        parroquiaDestino: values.parroquiaDestino || values.iglesiaBautizo || null,
        fechaEmision: values.fechaEmision ? values.fechaEmision.format('YYYY-MM-DD') : null,
        contrayente: values.contrayente,
        conyuge: values.conyuge,
        padresTexto: values.padresTexto || null,
        iglesiaBautizo: values.iglesiaBautizo || values.parroquiaDestino || null,
        lugarBautizo: values.lugarBautizo || null,
        fechaBautizo: values.fechaBautizo ? values.fechaBautizo.format('YYYY-MM-DD') : null,
        tomo: values.tomo || null,
        folio: values.folio || null,
        numero: values.numero || null,
        lugarMatrimonio: values.lugarMatrimonio || null,
        fechaMatrimonio: values.fechaMatrimonio
          ? values.fechaMatrimonio.format('YYYY-MM-DD')
          : null,
        observaciones: values.observaciones || null,
      };
      if (editingAviso) {
        await matrimoniosApi.updateAviso(editingAviso.id, payload);
        message.success('Aviso actualizado.');
      } else {
        await matrimoniosApi.createAviso(payload);
        message.success('Aviso de Matrimonio registrado.');
      }
      setModalAvisoOpen(false);
      cargarAvisos();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    } finally {
      setSavingAviso(false);
    }
  };

  const handleEliminarAviso = async (id: number) => {
    try {
      await matrimoniosApi.removeAviso(id);
      message.success('Aviso eliminado.');
      cargarAvisos();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    }
  };

  // =========================================================================
  // COLUMNAS DE TABLAS
  // =========================================================================

  const columnsActas: ColumnsType<Matrimonio> = [
    {
      title: 'Libro / Folio / Acta',
      key: 'libro',
      width: 150,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>Libro {r.libro}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Folio {r.folio} · Acta {r.numeroActa}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Esposo',
      key: 'esposo',
      width: 240,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong style={{ whiteSpace: 'normal' }}>
            {r.esposo.apellidos} {r.esposo.nombres}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.esposo.cedula ? `CI: ${r.esposo.cedula}` : 'Sin cédula'}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Esposa',
      key: 'esposa',
      width: 240,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong style={{ whiteSpace: 'normal' }}>
            {r.esposa.apellidos} {r.esposa.nombres}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.esposa.cedula ? `CI: ${r.esposa.cedula}` : 'Sin cédula'}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Fecha Matrimonio',
      dataIndex: 'fechaMatrimonio',
      key: 'fechaMatrimonio',
      width: 130,
      render: (val: string) => dayjs(val).format('DD/MM/YYYY'),
    },
    {
      title: 'Sacerdote',
      key: 'ministro',
      width: 185,
      responsive: ['lg'],
      render: (_, r) =>
        r.ministro
          ? `${r.ministro.titulo} ${r.ministro.nombres} ${r.ministro.apellidos}`
          : r.ministroExterno || '—',
    },
    {
      title: 'Pago',
      key: 'pago',
      width: 115,
      render: (_, r) => {
        if (!r.pago) return <Tag>Sin registro</Tag>;
        const color =
          r.pago.estado === 'PAGADO'
            ? 'green'
            : r.pago.estado === 'EXONERADO'
              ? 'gold'
              : 'red';
        return (
          <Tag color={color}>
            {r.pago.estado}
            {r.pago.estado !== 'EXONERADO' ? ` $${Number(r.pago.monto).toFixed(2)}` : ''}
          </Tag>
        );
      },
    },
    {
      title: 'Acciones',
      key: 'acciones',
      width: 126,
      fixed: 'right',
      render: (_, r) => (
        <Space size="small" onClick={(e) => e.stopPropagation()}>
          <Tooltip title="Ver / Imprimir Acta de Matrimonio">
            <Button size="small" icon={<PrinterOutlined />} onClick={() => setCertActa(r)} />
          </Tooltip>
          <Tooltip title="Editar">
            <Button size="small" icon={<EditOutlined />} onClick={() => abrirEditarActa(r)} />
          </Tooltip>
          <Popconfirm
            title="¿Eliminar esta acta de matrimonio?"
            onConfirm={() => handleEliminarActa(r.id)}
            okText="Eliminar"
            cancelText="Cancelar"
          >
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const columnsNotis: ColumnsType<NotificacionMatrimonio> = [
    {
      title: 'Contrayente',
      dataIndex: 'contrayente',
      key: 'contrayente',
      width: 240,
      render: (val: string) => <Text strong>{val}</Text>,
    },
    {
      title: 'Cónyuge',
      dataIndex: 'conyuge',
      key: 'conyuge',
      width: 240,
    },
    {
      title: 'Parroquia de Bautizo',
      key: 'bau',
      render: (_, r) => (
        <Space direction="vertical" size={0} style={{ fontSize: 12 }}>
          <span>{r.iglesiaBautizo || '—'}</span>
          {r.tomo && (
            <Text type="secondary">
              Tomo {r.tomo} · Pág. {r.pagina || '-'} · Acta {r.acta || '-'}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Fecha Matrimonio',
      dataIndex: 'fechaMatrimonio',
      key: 'fechaMatrimonio',
      width: 135,
      render: (val: string | null) => (val ? dayjs(val).format('DD/MM/YYYY') : '—'),
    },
    {
      title: 'Acciones',
      key: 'acciones',
      width: 96,
      render: (_, r) => (
        <Space size="small" onClick={(e) => e.stopPropagation()}>
          <Button size="small" icon={<EditOutlined />} onClick={() => abrirEditarNoti(r)} />
          <Popconfirm
            title="¿Eliminar esta notificación?"
            onConfirm={() => handleEliminarNoti(r.id)}
            okText="Eliminar"
            cancelText="Cancelar"
          >
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const columnsAvisos: ColumnsType<AvisoMatrimonio> = [
    {
      title: 'Contrayente',
      dataIndex: 'contrayente',
      key: 'contrayente',
      width: 230,
      render: (val: string) => <Text strong>{val}</Text>,
    },
    {
      title: 'Cónyuge',
      dataIndex: 'conyuge',
      key: 'conyuge',
      width: 230,
    },
    {
      title: 'Bautizo / Lugar Matrimonio',
      key: 'lugar',
      render: (_, r) => (
        <Space direction="vertical" size={0} style={{ fontSize: 12 }}>
          <span>Bau.: {r.iglesiaBautizo || '—'}</span>
          <Text type="secondary">Mat.: {r.lugarMatrimonio || '—'}</Text>
        </Space>
      ),
    },
    {
      title: 'Fecha Matrimonio',
      dataIndex: 'fechaMatrimonio',
      key: 'fechaMatrimonio',
      width: 135,
      render: (val: string | null) => (val ? dayjs(val).format('DD/MM/YYYY') : '—'),
    },
    {
      title: 'Acciones',
      key: 'acciones',
      width: 126,
      render: (_, r) => (
        <Space size="small" onClick={(e) => e.stopPropagation()}>
          <Tooltip title="Ver / Imprimir Aviso de Matrimonio">
            <Button size="small" icon={<PrinterOutlined />} onClick={() => setCertAviso(r)} />
          </Tooltip>
          <Button size="small" icon={<EditOutlined />} onClick={() => abrirEditarAviso(r)} />
          <Popconfirm
            title="¿Eliminar este aviso?"
            onConfirm={() => handleEliminarAviso(r.id)}
            okText="Eliminar"
            cancelText="Cancelar"
          >
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header-bar">
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Matrimonio — Actas, Notificaciones y Avisos
          </Title>
          <Text type="secondary">
            Gestión integral del sacramento del Matrimonio con Registro Civil, testigos, padrinos, notas y avisos
          </Text>
        </div>
        {activeTab === 'actas' && (
          <Button type="primary" icon={<PlusOutlined />} size="large" onClick={abrirNuevaActa}>
            Nueva Acta de Matrimonio
          </Button>
        )}
        {activeTab === 'notificaciones' && (
          <Button type="primary" icon={<PlusOutlined />} size="large" onClick={abrirNuevaNoti}>
            Nueva Notificación
          </Button>
        )}
        {activeTab === 'avisos' && (
          <Button type="primary" icon={<PlusOutlined />} size="large" onClick={abrirNuevoAviso}>
            Nuevo Aviso
          </Button>
        )}
      </div>

      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'actas',
              label: (
                <span>
                  <HeartOutlined /> Actas de Matrimonio ({actas.length})
                </span>
              ),
              children: (
                <>
                  <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
                    <Col xs={24} md={14}>
                      <Input
                        allowClear
                        prefix={<SearchOutlined />}
                        placeholder="Buscar por esposo, esposa, cédula, folio o acta..."
                        value={searchActa}
                        onChange={(e) => setSearchActa(e.target.value)}
                      />
                    </Col>
                    <Col xs={16} md={6}>
                      <Input
                        allowClear
                        placeholder="Filtrar por Libro (ej. 5)"
                        value={libroFilter}
                        onChange={(e) => setLibroFilter(e.target.value)}
                      />
                    </Col>
                    <Col xs={8} md={4} style={{ textAlign: 'right' }}>
                      <Button
                        icon={<ReloadOutlined />}
                        onClick={() => {
                          setSearchActa('');
                          setLibroFilter('');
                          cargarActas('', '');
                        }}
                      >
                        Limpiar
                      </Button>
                    </Col>
                  </Row>

                  <Table<Matrimonio>
                    rowKey="id"
                    loading={loadingActas}
                    columns={columnsActas}
                    dataSource={actas}
                    scroll={{ x: 1180 }}
                    rowClassName={() => 'clickable-table-row'}
                    onRow={(record) => ({ onClick: () => setDetailActa(record) })}
                    pagination={{ pageSize: 10, showTotal: (t) => `${t} actas de matrimonio` }}
                  />
                </>
              ),
            },
            {
              key: 'notificaciones',
              label: (
                <span>
                  <MailOutlined /> Notificaciones ({notificaciones.length})
                </span>
              ),
              children: (
                <>
                  <Row gutter={12} style={{ marginBottom: 16 }}>
                    <Col xs={24} md={20}>
                      <Input
                        allowClear
                        prefix={<SearchOutlined />}
                        placeholder="Buscar por contrayente, cónyuge, iglesia de bautizo o tomo..."
                        value={searchNoti}
                        onChange={(e) => setSearchNoti(e.target.value)}
                      />
                    </Col>
                    <Col xs={24} md={4} style={{ textAlign: 'right' }}>
                      <Button
                        icon={<ReloadOutlined />}
                        onClick={() => {
                          setSearchNoti('');
                          cargarNotificaciones('');
                        }}
                      >
                        Limpiar
                      </Button>
                    </Col>
                  </Row>

                  <Table<NotificacionMatrimonio>
                    rowKey="id"
                    loading={loadingNotis}
                    columns={columnsNotis}
                    dataSource={notificaciones}
                    scroll={{ x: 920 }}
                    rowClassName={() => 'clickable-table-row'}
                    onRow={(record) => ({ onClick: () => setDetailNoti(record) })}
                    pagination={{ pageSize: 10, showTotal: (t) => `${t} notificaciones` }}
                  />
                </>
              ),
            },
            {
              key: 'avisos',
              label: (
                <span>
                  <BellOutlined /> Avisos ({avisos.length})
                </span>
              ),
              children: (
                <>
                  <Row gutter={12} style={{ marginBottom: 16 }}>
                    <Col xs={24} md={20}>
                      <Input
                        allowClear
                        prefix={<SearchOutlined />}
                        placeholder="Buscar por contrayente, cónyuge, iglesia o lugar de matrimonio..."
                        value={searchAviso}
                        onChange={(e) => setSearchAviso(e.target.value)}
                      />
                    </Col>
                    <Col xs={24} md={4} style={{ textAlign: 'right' }}>
                      <Button
                        icon={<ReloadOutlined />}
                        onClick={() => {
                          setSearchAviso('');
                          cargarAvisos('');
                        }}
                      >
                        Limpiar
                      </Button>
                    </Col>
                  </Row>

                  <Table<AvisoMatrimonio>
                    rowKey="id"
                    loading={loadingAvisos}
                    columns={columnsAvisos}
                    dataSource={avisos}
                    scroll={{ x: 920 }}
                    rowClassName={() => 'clickable-table-row'}
                    onRow={(record) => ({ onClick: () => setDetailAviso(record) })}
                    pagination={{ pageSize: 10, showTotal: (t) => `${t} avisos` }}
                  />
                </>
              ),
            },
          ]}
        />
      </Card>

      {/* Drawer de Ingreso/Edición de Acta de Matrimonio */}
      <Drawer
        title={
          editingActa
            ? `Editar Acta de Matrimonio #${editingActa.id}`
            : 'Registrar Acta de Matrimonio'
        }
        width={820}
        open={drawerActaOpen}
        onClose={() => setDrawerActaOpen(false)}
        destroyOnClose
        extra={
          <Space>
            <Button onClick={() => setDrawerActaOpen(false)}>Cancelar</Button>
            <Button type="primary" loading={savingActa} onClick={() => actaForm.submit()}>
              {editingActa ? 'Actualizar Acta' : 'Guardar Matrimonio'}
            </Button>
          </Space>
        }
      >
        <Form form={actaForm} layout="vertical" onFinish={handleGuardarActa}>
          <Divider orientation="left" style={{ marginTop: 0 }}>
            1. Contrayentes (Esposo y Esposa)
          </Divider>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="esposoId"
                label="Esposo"
                rules={[{ required: true, message: 'Seleccione o registre al esposo.' }]}
              >
                <PersonaPicker
                  placeholder="Buscar esposo por cédula o nombre..."
                  initialPersona={editingActa?.esposo}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="esposaId"
                label="Esposa"
                rules={[{ required: true, message: 'Seleccione o registre a la esposa.' }]}
              >
                <PersonaPicker
                  placeholder="Buscar esposa por cédula o nombre..."
                  initialPersona={editingActa?.esposa}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">2. Libro Parroquial y Celebración</Divider>
          <Row gutter={16}>
            <Col xs={24} sm={6}>
              <Form.Item
                name="libro"
                label="Libro"
                rules={[{ required: true, message: 'Ingrese el libro.' }]}
              >
                <Input placeholder="Ej. 7" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={6}>
              <Form.Item
                name="folio"
                label="Folio"
                rules={[{ required: true, message: 'Ingrese el folio.' }]}
              >
                <Input placeholder="Ej. 385" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={6}>
              <Form.Item
                name="numeroActa"
                label="Número / Acta"
                rules={[{ required: true, message: 'Ingrese el número.' }]}
              >
                <Input placeholder="Ej. 385" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={6}>
              <Form.Item
                name="fechaMatrimonio"
                label="Fecha Matrimonio"
                rules={[{ required: true, message: 'Seleccione la fecha.' }]}
              >
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={14}>
              <MinistroCelebranteField
                form={actaForm}
                parrocos={parrocos}
                initialMinistro={editingActa?.ministro}
                textPlaceholder="Ej. PBRO. FRANCISCO GIL"
                onParrocoCreated={(nuevo) =>
                  setParrocos((prev) =>
                    prev.some((p) => p.id === nuevo.id) ? prev : [...prev, nuevo],
                  )
                }
              />
            </Col>
            <Col xs={24} sm={10}>
              <Form.Item name="parrocoId" label="Párroco que Certifica">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Seleccione párroco"
                  options={buildParrocoOptions(parrocos, [editingActa?.parroco])}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">3. Datos del Registro Civil (Opcional)</Divider>
          <Row gutter={12}>
            <Col xs={12} sm={4}>
              <Form.Item name="rcAnio" label="Año">
                <Input placeholder="2025" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={4}>
              <Form.Item name="rcTomo" label="Tomo">
                <Input placeholder="6" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={4}>
              <Form.Item name="rcFolio" label="Folio R.C.">
                <Input placeholder="127" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={5}>
              <Form.Item name="rcActa" label="Acta R.C.">
                <Input placeholder="2127" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={7}>
              <Form.Item name="rcParroquia" label="Parroquia Civil / Cantón">
                <Input placeholder="CUENCA / SAYAUSÍ" />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">4. Testigos y Padrinos</Divider>
          <Form.List name="participantes">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }, index) => (
                  <Row gutter={12} key={key} align="middle">
                    <Col xs={24} sm={7}>
                      <Form.Item
                        {...restField}
                        name={[name, 'rol']}
                        label={index === 0 ? 'Rol' : undefined}
                      >
                        <Select
                          options={[
                            { value: 'TESTIGO', label: 'Testigo' },
                            { value: 'PADRINO', label: 'Padrino' },
                            { value: 'MADRINA', label: 'Madrina' },
                          ]}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={21} sm={15}>
                      <Form.Item
                        {...restField}
                        name={[name, 'personaId']}
                        label={index === 0 ? 'Persona' : undefined}
                      >
                        <PersonaPicker
                          placeholder="Buscar o registrar testigo/padrino..."
                          initialPersona={editingActa?.participantes[index]?.persona}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={3} sm={2} style={{ marginTop: index === 0 ? 6 : -20 }}>
                      <Button
                        type="text"
                        danger
                        icon={<MinusCircleOutlined />}
                        onClick={() => remove(name)}
                      />
                    </Col>
                  </Row>
                ))}
                {fields.length < 6 && (
                  <Form.Item>
                    <Button
                      type="dashed"
                      onClick={() => add({ rol: 'TESTIGO' })}
                      block
                      icon={<PlusOutlined />}
                    >
                      Agregar Testigo / Padrino
                    </Button>
                  </Form.Item>
                )}
              </>
            )}
          </Form.List>

          <Divider orientation="left">5. Observaciones / Nota Marginal y Pago</Divider>
          <Form.Item name="notaMarginal" label="Observaciones / Licencias / Notas Marginales">
            <Input.TextArea rows={2} placeholder="Ej. Con licencia para casarse en..." />
          </Form.Item>

          <PagoFormSection
            form={actaForm}
            aranceles={aranceles}
            incluirPago={incluirPago}
            onToggleIncluirPago={setIncluirPago}
          />
        </Form>
      </Drawer>

      {/* Modal Crear/Editar Notificación */}
      <Modal
        title={
          editingNoti
            ? 'Editar Notificación de Matrimonio'
            : 'Nueva Notificación de Matrimonio (Nota Marginal)'
        }
        open={modalNotiOpen}
        onCancel={() => setModalNotiOpen(false)}
        onOk={() => notiForm.submit()}
        okText={editingNoti ? 'Actualizar' : 'Guardar'}
        cancelText="Cancelar"
        confirmLoading={savingNoti}
        width={720}
        destroyOnClose
      >
        <Form form={notiForm} layout="vertical" onFinish={handleGuardarNoti}>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="contrayente"
                label="Contrayente (Bautizado)"
                rules={[{ required: true, message: 'Campo obligatorio.' }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="conyuge"
                label="Cónyuge (Con quien contrajo matrimonio)"
                rules={[{ required: true, message: 'Campo obligatorio.' }]}
              >
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="padresTexto" label="Padres del Contrayente">
            <Input placeholder="Ej. MANUEL SARAGURO Y CARMELINA BERMEO" />
          </Form.Item>
          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item name="iglesiaBautizo" label="Iglesia de Bautizo">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="lugarBautizo" label="Lugar de Bautizo">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="fechaBautizo" label="Fecha de Bautizo">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col xs={8} sm={6}>
              <Form.Item name="tomo" label="Tomo">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={8} sm={6}>
              <Form.Item name="pagina" label="Página">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={8} sm={6}>
              <Form.Item name="acta" label="Acta">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={6}>
              <Form.Item name="fechaMatrimonio" label="Fecha Matrimonio">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="observaciones" label="Observaciones">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal Crear/Editar Aviso */}
      <Modal
        title={editingAviso ? 'Editar Aviso de Matrimonio' : 'Nuevo Aviso de Matrimonio'}
        open={modalAvisoOpen}
        onCancel={() => setModalAvisoOpen(false)}
        onOk={() => avisoForm.submit()}
        okText={editingAviso ? 'Actualizar' : 'Guardar'}
        cancelText="Cancelar"
        confirmLoading={savingAviso}
        width={720}
        destroyOnClose
      >
        <Form form={avisoForm} layout="vertical" onFinish={handleGuardarAviso}>
          <Row gutter={16}>
            <Col xs={24} sm={16}>
              <Form.Item name="parroquiaDestino" label="Rvdo. Párroco de (Parroquia Destino)">
                <Input placeholder="Ej. CORAZÓN DE JESÚS" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="fechaEmision" label="Fecha de Emisión">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="contrayente"
                label="Contrayente"
                rules={[{ required: true, message: 'Campo obligatorio.' }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="conyuge"
                label="Cónyuge"
                rules={[{ required: true, message: 'Campo obligatorio.' }]}
              >
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="padresTexto" label="Padres">
            <Input />
          </Form.Item>
          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item name="iglesiaBautizo" label="Iglesia de Bautizo">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="lugarBautizo" label="Lugar de Bautizo">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="fechaBautizo" label="Fecha de Bautizo">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col xs={8} sm={4}>
              <Form.Item name="tomo" label="Tomo">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={8} sm={4}>
              <Form.Item name="folio" label="Folio">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={8} sm={4}>
              <Form.Item name="numero" label="Número">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={6}>
              <Form.Item name="lugarMatrimonio" label="Lugar Matrimonio">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={6}>
              <Form.Item name="fechaMatrimonio" label="Fecha Matrimonio">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="observaciones" label="Observaciones">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Ficha Moderna: Acta de Matrimonio */}
      <FichaDetalleModal
        open={Boolean(detailActa)}
        onClose={() => setDetailActa(null)}
        onEdit={
          detailActa
            ? () => {
                const rec = detailActa;
                setDetailActa(null);
                abrirEditarActa(rec);
              }
            : undefined
        }
        onPrint={
          detailActa
            ? () => {
                const rec = detailActa;
                setDetailActa(null);
                setCertActa(rec);
              }
            : undefined
        }
        printLabel="Acta de Matrimonio"
        onDelete={
          detailActa
            ? async () => {
                const id = detailActa.id;
                setDetailActa(null);
                await handleEliminarActa(id);
              }
            : undefined
        }
        deleteConfirmTitle="¿Eliminar esta acta de matrimonio?"
        badgeText="ACTA DE MATRIMONIO"
        badgeColor="magenta"
        title={
          detailActa
            ? `${detailActa.esposo.apellidos} ${detailActa.esposo.nombres} & ${detailActa.esposa.apellidos} ${detailActa.esposa.nombres}`
            : ''
        }
        subtitle={
          detailActa
            ? `Libro ${detailActa.libro} · Folio ${detailActa.folio} · Acta ${detailActa.numeroActa}`
            : undefined
        }
        tags={
          detailActa ? (
            <>
              <Tag color="magenta">
                {dayjs(detailActa.fechaMatrimonio).format('DD [de] MMMM [de] YYYY')}
              </Tag>
              {detailActa.pago ? (
                <Tag
                  color={
                    detailActa.pago.estado === 'PAGADO'
                      ? 'green'
                      : detailActa.pago.estado === 'EXONERADO'
                        ? 'gold'
                        : 'red'
                  }
                >
                  {detailActa.pago.estado}
                  {detailActa.pago.estado !== 'EXONERADO'
                    ? ` · $${Number(detailActa.pago.monto).toFixed(2)}`
                    : ''}
                </Tag>
              ) : (
                <Tag>Sin pago registrado</Tag>
              )}
            </>
          ) : null
        }
        sections={
          detailActa
            ? [
                {
                  title: 'Contrayentes',
                  icon: <HeartOutlined />,
                  fields: [
                    {
                      label: 'Esposo',
                      value: `${detailActa.esposo.apellidos} ${detailActa.esposo.nombres}${
                        detailActa.esposo.cedula ? ` (CI: ${detailActa.esposo.cedula})` : ''
                      }`,
                    },
                    {
                      label: 'Esposa',
                      value: `${detailActa.esposa.apellidos} ${detailActa.esposa.nombres}${
                        detailActa.esposa.cedula ? ` (CI: ${detailActa.esposa.cedula})` : ''
                      }`,
                    },
                  ],
                },
                {
                  title: 'Datos de la Celebración',
                  icon: <BookOutlined />,
                  fields: [
                    {
                      label: 'Fecha de Matrimonio',
                      value: dayjs(detailActa.fechaMatrimonio).format('DD [de] MMMM [de] YYYY'),
                    },
                    {
                      label: 'Ubicación en Libro',
                      value: `Libro ${detailActa.libro} · Folio ${detailActa.folio} · Acta ${detailActa.numeroActa}`,
                    },
                    {
                      label: 'Sacerdote Celebrante',
                      value: renderMinistroDetalle(
                        detailActa.ministro,
                        detailActa.ministroExterno,
                      ),
                    },
                    {
                      label: 'Párroco que Certifica',
                      value: detailActa.parroco
                        ? `${detailActa.parroco.titulo} ${detailActa.parroco.nombres} ${detailActa.parroco.apellidos}`
                        : null,
                    },
                  ],
                },
                {
                  title: 'Testigos y Padrinos',
                  icon: <TeamOutlined />,
                  customContent:
                    detailActa.participantes.length > 0 ? (
                      <Space wrap size={[8, 8]}>
                        {detailActa.participantes.map((p) => (
                          <Tag
                            key={p.id}
                            color={
                              p.rol === 'TESTIGO'
                                ? 'geekblue'
                                : p.rol === 'MADRINA'
                                  ? 'magenta'
                                  : 'purple'
                            }
                            style={{ padding: '4px 10px', fontSize: 13 }}
                          >
                            <strong>
                              {p.rol === 'TESTIGO'
                                ? 'Testigo'
                                : p.rol === 'MADRINA'
                                  ? 'Madrina'
                                  : 'Padrino'}
                              :
                            </strong>{' '}
                            {p.persona.apellidos} {p.persona.nombres}
                          </Tag>
                        ))}
                      </Space>
                    ) : (
                      <Text type="secondary">No se registraron testigos ni padrinos.</Text>
                    ),
                },
                {
                  title: 'Datos del Registro Civil',
                  icon: <BankOutlined />,
                  fields: [
                    { label: 'Año', value: detailActa.rcAnio, span: 6 },
                    { label: 'Tomo', value: detailActa.rcTomo, span: 6 },
                    { label: 'Folio R.C.', value: detailActa.rcFolio, span: 6 },
                    { label: 'Acta R.C.', value: detailActa.rcActa, span: 6 },
                    { label: 'Parroquia Civil / Cantón', value: detailActa.rcParroquia, span: 24 },
                  ],
                },
                {
                  title: 'Observaciones y Arancel',
                  icon: <FileTextOutlined />,
                  fields: [
                    { label: 'Nota Marginal / Observaciones', value: detailActa.notaMarginal, span: 24 },
                    {
                      label: 'Estado de Pago / Arancel',
                      value: detailActa.pago ? (
                        <Tag
                          icon={<DollarOutlined />}
                          color={
                            detailActa.pago.estado === 'PAGADO'
                              ? 'green'
                              : detailActa.pago.estado === 'EXONERADO'
                                ? 'gold'
                                : 'red'
                          }
                        >
                          {detailActa.pago.estado} — ${Number(detailActa.pago.monto).toFixed(2)}
                        </Tag>
                      ) : (
                        'Sin pago registrado'
                      ),
                      span: 24,
                    },
                  ],
                },
              ]
            : []
        }
      />

      {/* Ficha Moderna: Notificación */}
      <FichaDetalleModal
        open={Boolean(detailNoti)}
        onClose={() => setDetailNoti(null)}
        onEdit={
          detailNoti
            ? () => {
                const rec = detailNoti;
                setDetailNoti(null);
                abrirEditarNoti(rec);
              }
            : undefined
        }
        onDelete={
          detailNoti
            ? async () => {
                const id = detailNoti.id;
                setDetailNoti(null);
                await handleEliminarNoti(id);
              }
            : undefined
        }
        badgeText="NOTIFICACIÓN DE MATRIMONIO"
        badgeColor="blue"
        title={detailNoti ? detailNoti.contrayente : ''}
        subtitle={detailNoti ? `Contrajo matrimonio con: ${detailNoti.conyuge}` : undefined}
        sections={
          detailNoti
            ? [
                {
                  title: 'Datos de Bautizo y Matrimonio',
                  icon: <MailOutlined />,
                  fields: [
                    { label: 'Contrayente', value: detailNoti.contrayente },
                    { label: 'Cónyuge', value: detailNoti.conyuge },
                    { label: 'Padres', value: detailNoti.padresTexto, span: 24 },
                    { label: 'Iglesia de Bautizo', value: detailNoti.iglesiaBautizo },
                    { label: 'Lugar de Bautizo', value: detailNoti.lugarBautizo },
                    {
                      label: 'Fecha de Bautizo',
                      value: detailNoti.fechaBautizo
                        ? dayjs(detailNoti.fechaBautizo).format('DD [de] MMMM [de] YYYY')
                        : null,
                    },
                    {
                      label: 'Fecha de Matrimonio',
                      value: detailNoti.fechaMatrimonio
                        ? dayjs(detailNoti.fechaMatrimonio).format('DD [de] MMMM [de] YYYY')
                        : null,
                    },
                    { label: 'Tomo', value: detailNoti.tomo, span: 8 },
                    { label: 'Página', value: detailNoti.pagina, span: 8 },
                    { label: 'Acta', value: detailNoti.acta, span: 8 },
                    { label: 'Observaciones', value: detailNoti.observaciones, span: 24 },
                  ],
                },
              ]
            : []
        }
      />

      {/* Ficha Moderna: Aviso */}
      <FichaDetalleModal
        open={Boolean(detailAviso)}
        onClose={() => setDetailAviso(null)}
        onEdit={
          detailAviso
            ? () => {
                const rec = detailAviso;
                setDetailAviso(null);
                abrirEditarAviso(rec);
              }
            : undefined
        }
        onPrint={
          detailAviso
            ? () => {
                const rec = detailAviso;
                setDetailAviso(null);
                setCertAviso(rec);
              }
            : undefined
        }
        printLabel="Imprimir Aviso"
        onDelete={
          detailAviso
            ? async () => {
                const id = detailAviso.id;
                setDetailAviso(null);
                await handleEliminarAviso(id);
              }
            : undefined
        }
        badgeText="AVISO DE MATRIMONIO"
        badgeColor="orange"
        title={detailAviso ? detailAviso.contrayente : ''}
        subtitle={detailAviso ? `Cónyuge: ${detailAviso.conyuge}` : undefined}
        sections={
          detailAviso
            ? [
                {
                  title: 'Detalle del Aviso Parroquial',
                  icon: <BellOutlined />,
                  fields: [
                    { label: 'Contrayente', value: detailAviso.contrayente },
                    { label: 'Cónyuge', value: detailAviso.conyuge },
                    { label: 'Padres', value: detailAviso.padresTexto, span: 24 },
                    { label: 'Iglesia de Bautizo', value: detailAviso.iglesiaBautizo },
                    { label: 'Lugar de Bautizo', value: detailAviso.lugarBautizo },
                    {
                      label: 'Fecha de Bautizo',
                      value: detailAviso.fechaBautizo
                        ? dayjs(detailAviso.fechaBautizo).format('DD [de] MMMM [de] YYYY')
                        : null,
                    },
                    { label: 'Lugar de Matrimonio', value: detailAviso.lugarMatrimonio },
                    {
                      label: 'Fecha de Matrimonio',
                      value: detailAviso.fechaMatrimonio
                        ? dayjs(detailAviso.fechaMatrimonio).format('DD [de] MMMM [de] YYYY')
                        : null,
                    },
                    { label: 'Tomo', value: detailAviso.tomo, span: 8 },
                    { label: 'Folio', value: detailAviso.folio, span: 8 },
                    { label: 'Número', value: detailAviso.numero, span: 8 },
                    { label: 'Observaciones', value: detailAviso.observaciones, span: 24 },
                  ],
                },
              ]
            : []
        }
      />

      <CertificadoPreviewModal
        target={
          certActa
            ? { tipo: 'MATRIMONIO', record: certActa }
            : certAviso
              ? { tipo: 'AVISO_MATRIMONIO', record: certAviso }
              : null
        }
        onClose={() => {
          setCertActa(null);
          setCertAviso(null);
        }}
        parrocos={parrocos}
        configParroquia={configParroquia}
      />
    </div>
  );
}
