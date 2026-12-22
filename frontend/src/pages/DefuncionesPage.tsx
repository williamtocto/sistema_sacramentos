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
  InputNumber,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  BankOutlined,
  BookOutlined,
  DeleteOutlined,
  DollarOutlined,
  EditOutlined,
  FileProtectOutlined,
  FileTextOutlined,
  PlusOutlined,
  PrinterOutlined,
  ReloadOutlined,
  SearchOutlined,
  UserOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  configuracionApi,
  defuncionesApi,
  getApiErrorMessage,
  parrocosApi,
} from '../api/client';
import type {
  ConfiguracionParroquia,
  Defuncion,
  Parroco,
  Persona,
  TipoArancel,
} from '../types/sacramentos';
import { PersonaPrincipalSection } from '../components/PersonaPrincipalSection';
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

export default function DefuncionesPage() {
  const [form] = Form.useForm();
  const [registros, setRegistros] = useState<Defuncion[]>([]);
  const [parrocos, setParrocos] = useState<Parroco[]>([]);
  const [aranceles, setAranceles] = useState<TipoArancel[]>([]);
  const [configParroquia, setConfigParroquia] = useState<ConfiguracionParroquia | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [libroFilter, setLibroFilter] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Defuncion | null>(null);
  const [detailRecord, setDetailRecord] = useState<Defuncion | null>(null);
  const [certRecord, setCertRecord] = useState<Defuncion | null>(null);
  const [selectedPersona, setSelectedPersona] = useState<Persona | null>(null);
  const [incluirPago, setIncluirPago] = useState(true);

  const requestIdRef = useRef(0);
  const isFirstRender = useRef(true);

  const cargarDatos = async (q = searchText, libro = libroFilter) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    try {
      const data = await defuncionesApi.list({
        ...(q.trim() ? { q: q.trim() } : {}),
        ...(libro.trim() ? { libro: libro.trim() } : {}),
      });
      if (reqId === requestIdRef.current) setRegistros(data);
    } catch (err) {
      if (reqId === requestIdRef.current) message.error(getApiErrorMessage(err));
    } finally {
      if (reqId === requestIdRef.current) setLoading(false);
    }
  };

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

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      cargarDatos(searchText, libroFilter);
      return;
    }
    const timer = setTimeout(() => cargarDatos(searchText, libroFilter), 220);
    return () => clearTimeout(timer);
  }, [searchText, libroFilter]);

  const abrirNuevo = () => {
    setEditingRecord(null);
    setSelectedPersona(null);
    setIncluirPago(true);
    form.resetFields();

    const parrocoActual = parrocos.find((p) => p.esParrocoActual) ?? parrocos[0];
    const arancelDef = aranceles.find((a) => a.categoria === 'DEFUNCION');

    form.setFieldsValue({
      iglesia: configParroquia?.iglesiaPorDefecto || 'SAN PEDRO DE SAYAUSÍ',
      lugarCelebracion: configParroquia?.parroquiaCivil || 'SAYAUSÍ',
      lugarFallecimiento: configParroquia?.parroquiaCivil || 'SAYAUSÍ',
      ministroId: parrocoActual?.id,
      parrocoId: parrocoActual?.id,
      pago: {
        tipoArancelId: arancelDef?.id,
        estado: 'PAGADO',
        monto: arancelDef ? Number(arancelDef.valor) : 10,
        metodoPago: 'EFECTIVO',
        fechaPago: dayjs(),
      },
    });
    setDrawerOpen(true);
  };

  const abrirEditar = (record: Defuncion) => {
    setEditingRecord(record);
    setSelectedPersona(record.persona);
    setIncluirPago(Boolean(record.pago));
    form.resetFields();

    form.setFieldsValue({
      libro: record.libro,
      folio: record.folio,
      numeroActa: record.numeroActa,
      rcAnio: record.rcAnio,
      rcTomo: record.rcTomo,
      rcFolio: record.rcFolio,
      rcActa: record.rcActa,
      rcParroquia: record.rcParroquia,
      iglesia: record.iglesia,
      lugarCelebracion: record.lugarCelebracion,
      fechaCelebracion: record.fechaCelebracion ? dayjs(record.fechaCelebracion) : null,
      lugarFallecimiento: record.lugarFallecimiento,
      fechaFallecimiento: record.fechaFallecimiento ? dayjs(record.fechaFallecimiento) : null,
      edad: record.edad,
      causaMuerte: record.causaMuerte,
      cementerio: record.cementerio,
      ministroId: record.ministroId,
      ministroExterno: record.ministroExterno,
      parrocoId: record.parrocoId,
      notaMarginal: record.notaMarginal,
      padreId: record.persona.padreId,
      madreId: record.persona.madreId,
      persona: {
        cedula: record.persona.cedula,
        apellidos: record.persona.apellidos,
        nombres: record.persona.nombres,
        fechaNacimiento: record.persona.fechaNacimiento
          ? dayjs(record.persona.fechaNacimiento)
          : null,
        lugarNacimiento: record.persona.lugarNacimiento,
        sexo: record.persona.sexo,
      },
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
    setDrawerOpen(true);
  };

  const handleSeleccionarPersona = (persona: Persona | null) => {
    setSelectedPersona(persona);
    if (persona) {
      form.setFieldsValue({
        padreId: persona.padreId ?? null,
        madreId: persona.madreId ?? null,
        persona: {
          cedula: persona.cedula,
          apellidos: persona.apellidos,
          nombres: persona.nombres,
          fechaNacimiento: persona.fechaNacimiento ? dayjs(persona.fechaNacimiento) : null,
          lugarNacimiento: persona.lugarNacimiento,
          sexo: persona.sexo,
        },
      });
    } else {
      form.setFieldsValue({
        padreId: null,
        madreId: null,
        persona: {
          cedula: undefined,
          apellidos: undefined,
          nombres: undefined,
          fechaNacimiento: null,
          lugarNacimiento: undefined,
          sexo: undefined,
        },
      });
    }
  };

  const handleGuardar = async (values: Record<string, any>) => {
    if (!editingRecord && selectedPersona?.defuncion) {
      message.error('Esta persona ya tiene registrada un acta de Defunción.');
      return;
    }

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        personaId: selectedPersona?.id ?? null,
        persona: {
          cedula: values.persona?.cedula || null,
          apellidos: values.persona?.apellidos,
          nombres: values.persona?.nombres,
          fechaNacimiento: values.persona?.fechaNacimiento
            ? values.persona.fechaNacimiento.format('YYYY-MM-DD')
            : null,
          lugarNacimiento: values.persona?.lugarNacimiento || null,
          sexo: values.persona?.sexo || null,
        },
        padreId: values.padreId ?? null,
        madreId: values.madreId ?? null,
        libro: values.libro,
        folio: values.folio,
        numeroActa: values.numeroActa,
        rcAnio: values.rcAnio || null,
        rcTomo: values.rcTomo || null,
        rcFolio: values.rcFolio || null,
        rcActa: values.rcActa || null,
        rcParroquia: values.rcParroquia || null,
        iglesia: values.iglesia,
        lugarCelebracion: values.lugarCelebracion,
        fechaCelebracion: values.fechaCelebracion.format('YYYY-MM-DD'),
        lugarFallecimiento: values.lugarFallecimiento || null,
        fechaFallecimiento: values.fechaFallecimiento
          ? values.fechaFallecimiento.format('YYYY-MM-DD')
          : null,
        edad: values.edad ?? null,
        causaMuerte: values.causaMuerte || null,
        cementerio: values.cementerio || null,
        ministroId: values.ministroId ?? null,
        ministroExterno: values.ministroId ? null : values.ministroExterno || null,
        parrocoId: values.parrocoId ?? null,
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

      if (editingRecord) {
        await defuncionesApi.update(editingRecord.id, payload);
        message.success('Acta de Defunción actualizada.');
      } else {
        await defuncionesApi.create(payload);
        message.success('Acta de Defunción registrada correctamente.');
      }

      setDrawerOpen(false);
      cargarDatos();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleEliminar = async (id: number) => {
    try {
      await defuncionesApi.remove(id);
      message.success('Acta de Defunción eliminada.');
      cargarDatos();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    }
  };

  const columns: ColumnsType<Defuncion> = [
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
      title: 'Fallecido',
      key: 'persona',
      width: 260,
      render: (_, r) => (
        <Space direction="vertical" size={2}>
          <Text strong style={{ whiteSpace: 'normal' }}>
            {r.persona.apellidos} {r.persona.nombres}
          </Text>
          <Space size={6} wrap>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {r.persona.cedula ? `CI: ${r.persona.cedula}` : 'Sin cédula (histórico)'}
            </Text>
            {r.edad !== null && <Tag style={{ margin: 0 }}>{r.edad} años</Tag>}
          </Space>
        </Space>
      ),
    },
    {
      title: 'Fallecimiento',
      key: 'fallecimiento',
      width: 165,
      render: (_, r) => (
        <Space direction="vertical" size={0} style={{ fontSize: 12 }}>
          <span>
            {r.fechaFallecimiento ? dayjs(r.fechaFallecimiento).format('DD/MM/YYYY') : '—'}
          </span>
          {r.lugarFallecimiento && <Text type="secondary">{r.lugarFallecimiento}</Text>}
        </Space>
      ),
    },
    {
      title: 'Exequias',
      dataIndex: 'fechaCelebracion',
      key: 'fechaCelebracion',
      width: 120,
      render: (val: string) => dayjs(val).format('DD/MM/YYYY'),
    },
    {
      title: 'Sacerdote',
      key: 'ministro',
      width: 185,
      responsive: ['md'],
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
          <Tooltip title="Ver / Imprimir Acta de Defunción">
            <Button size="small" icon={<PrinterOutlined />} onClick={() => setCertRecord(r)} />
          </Tooltip>
          <Tooltip title="Editar">
            <Button size="small" icon={<EditOutlined />} onClick={() => abrirEditar(r)} />
          </Tooltip>
          <Popconfirm
            title="¿Eliminar esta acta de defunción?"
            onConfirm={() => handleEliminar(r.id)}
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
            Libro de Defunciones
          </Title>
          <Text type="secondary">
            Registro de actas de defunción, exequias, Registro Civil y causa de fallecimiento
          </Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} size="large" onClick={abrirNuevo}>
          Nueva Defunción
        </Button>
      </div>

      <Card>
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} md={14}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Buscar por cédula, apellidos, nombres, lugar o acta..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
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
                setSearchText('');
                setLibroFilter('');
                cargarDatos('', '');
              }}
            >
              Limpiar
            </Button>
          </Col>
        </Row>

        <Table<Defuncion>
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={registros}
          scroll={{ x: 1120 }}
          rowClassName={() => 'clickable-table-row'}
          onRow={(record) => ({ onClick: () => setDetailRecord(record) })}
          pagination={{ pageSize: 10, showTotal: (t) => `${t} actas de defunción` }}
        />
      </Card>

      {/* Drawer de Ingreso y Edición */}
      <Drawer
        title={
          editingRecord
            ? `Editar Acta de Defunción #${editingRecord.id}`
            : 'Registrar Acta de Defunción'
        }
        width={820}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        destroyOnClose
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>Cancelar</Button>
            <Button type="primary" loading={saving} onClick={() => form.submit()}>
              {editingRecord ? 'Actualizar Acta' : 'Guardar Defunción'}
            </Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical" onFinish={handleGuardar}>
          <Divider orientation="left" style={{ marginTop: 0 }}>
            1. Datos de la Persona Fallecida
          </Divider>
          <PersonaPrincipalSection
            selectedPersona={selectedPersona}
            onSelectPersona={handleSeleccionarPersona}
            isEditing={Boolean(editingRecord)}
            sacramentoActual="DEFUNCION"
          />

          <Divider orientation="left">2. Filiación (Padres — Opcional)</Divider>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item name="padreId" label="Padre">
                <PersonaPicker
                  placeholder="Buscar o crear padre..."
                  initialPersona={selectedPersona?.padre ?? editingRecord?.persona.padre}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="madreId" label="Madre">
                <PersonaPicker
                  placeholder="Buscar o crear madre..."
                  initialPersona={selectedPersona?.madre ?? editingRecord?.persona.madre}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">3. Libro Parroquial y Exequias</Divider>
          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="libro"
                label="Libro"
                rules={[{ required: true, message: 'Ingrese el libro.' }]}
              >
                <Input placeholder="Ej. 5" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="folio"
                label="Folio"
                rules={[{ required: true, message: 'Ingrese el folio.' }]}
              >
                <Input placeholder="Ej. 262" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="numeroActa"
                label="Número / Acta"
                rules={[{ required: true, message: 'Ingrese el número.' }]}
              >
                <Input placeholder="Ej. 786" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="fechaCelebracion"
                label="Fecha de Exequias / Celebración"
                rules={[{ required: true, message: 'Seleccione la fecha.' }]}
              >
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="iglesia" label="Iglesia / Templo">
                <Input placeholder="Ej. SAN PEDRO DE SAYAUSÍ" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="lugarCelebracion" label="Lugar de Exequias">
                <Input placeholder="Ej. SAYAUSÍ" />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">4. Datos del Fallecimiento</Divider>
          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item name="fechaFallecimiento" label="Fecha de Fallecimiento">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={10}>
              <Form.Item name="lugarFallecimiento" label="Lugar de Fallecimiento">
                <Input placeholder="Ej. SAYAUSÍ / CUENCA" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={6}>
              <Form.Item name="edad" label="Edad (años)">
                <InputNumber min={0} max={130} style={{ width: '100%' }} placeholder="Ej. 79" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item name="causaMuerte" label="Causa de Fallecimiento">
                <Input placeholder="Ej. NATURAL / PARO CARDIORRESPIRATORIO" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="cementerio" label="Cementerio / Sepultura">
                <Input placeholder="Ej. CEMENTERIO DE SAYAUSÍ" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={14}>
              <MinistroCelebranteField
                form={form}
                parrocos={parrocos}
                initialMinistro={editingRecord?.ministro}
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
                  options={buildParrocoOptions(parrocos, [editingRecord?.parroco])}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">5. Datos del Registro Civil (Opcional)</Divider>
          <Row gutter={12}>
            <Col xs={12} sm={4}>
              <Form.Item name="rcAnio" label="Año">
                <Input placeholder="2023" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={4}>
              <Form.Item name="rcTomo" label="Tomo">
                <Input placeholder="11" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={4}>
              <Form.Item name="rcFolio" label="Folio R.C.">
                <Input placeholder="23" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={5}>
              <Form.Item name="rcActa" label="Acta R.C.">
                <Input placeholder="23" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={7}>
              <Form.Item name="rcParroquia" label="Parroquia Civil / Cantón">
                <Input placeholder="SAYAUSÍ / CUENCA" />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">6. Observaciones y Pago</Divider>
          <Form.Item name="notaMarginal" label="Observaciones / Nota Marginal">
            <Input.TextArea rows={2} placeholder="Ej. Estado civil, familiares, observaciones..." />
          </Form.Item>

          <PagoFormSection
            form={form}
            aranceles={aranceles}
            incluirPago={incluirPago}
            onToggleIncluirPago={setIncluirPago}
          />
        </Form>
      </Drawer>

      {/* Ficha Moderna de Detalle */}
      <FichaDetalleModal
        open={Boolean(detailRecord)}
        onClose={() => setDetailRecord(null)}
        onEdit={
          detailRecord
            ? () => {
                const rec = detailRecord;
                setDetailRecord(null);
                abrirEditar(rec);
              }
            : undefined
        }
        onPrint={
          detailRecord
            ? () => {
                const rec = detailRecord;
                setDetailRecord(null);
                setCertRecord(rec);
              }
            : undefined
        }
        printLabel="Acta de Defunción"
        onDelete={
          detailRecord
            ? async () => {
                const id = detailRecord.id;
                setDetailRecord(null);
                await handleEliminar(id);
              }
            : undefined
        }
        deleteConfirmTitle="¿Eliminar esta acta de defunción?"
        badgeText="ACTA DE DEFUNCIÓN"
        badgeColor="default"
        title={
          detailRecord
            ? `${detailRecord.persona.apellidos} ${detailRecord.persona.nombres}`
            : ''
        }
        subtitle={
          detailRecord
            ? `Libro ${detailRecord.libro} · Folio ${detailRecord.folio} · Acta ${detailRecord.numeroActa}`
            : undefined
        }
        tags={
          detailRecord ? (
            <>
              <Tag color={detailRecord.persona.cedula ? 'geekblue' : 'default'}>
                {detailRecord.persona.cedula
                  ? `CI: ${detailRecord.persona.cedula}`
                  : 'Sin cédula (histórico)'}
              </Tag>
              {detailRecord.edad !== null && <Tag color="volcano">{detailRecord.edad} años</Tag>}
              {detailRecord.pago ? (
                <Tag
                  color={
                    detailRecord.pago.estado === 'PAGADO'
                      ? 'green'
                      : detailRecord.pago.estado === 'EXONERADO'
                        ? 'gold'
                        : 'red'
                  }
                >
                  {detailRecord.pago.estado}
                  {detailRecord.pago.estado !== 'EXONERADO'
                    ? ` · $${Number(detailRecord.pago.monto).toFixed(2)}`
                    : ''}
                </Tag>
              ) : (
                <Tag>Sin pago registrado</Tag>
              )}
            </>
          ) : null
        }
        sections={
          detailRecord
            ? [
                {
                  title: 'Datos del Fallecimiento',
                  icon: <FileProtectOutlined />,
                  fields: [
                    {
                      label: 'Fecha de Fallecimiento',
                      value: detailRecord.fechaFallecimiento
                        ? dayjs(detailRecord.fechaFallecimiento).format('DD [de] MMMM [de] YYYY')
                        : null,
                    },
                    { label: 'Lugar de Fallecimiento', value: detailRecord.lugarFallecimiento },
                    {
                      label: 'Edad al Fallecer',
                      value: detailRecord.edad !== null ? `${detailRecord.edad} años` : null,
                    },
                    { label: 'Causa de Fallecimiento', value: detailRecord.causaMuerte },
                    { label: 'Cementerio / Sepultura', value: detailRecord.cementerio, span: 24 },
                  ],
                },
                {
                  title: 'Exequias y Celebración',
                  icon: <BookOutlined />,
                  fields: [
                    {
                      label: 'Fecha de Exequias',
                      value: dayjs(detailRecord.fechaCelebracion).format('DD [de] MMMM [de] YYYY'),
                    },
                    { label: 'Iglesia / Templo', value: detailRecord.iglesia },
                    { label: 'Lugar de Celebración', value: detailRecord.lugarCelebracion },
                    {
                      label: 'Sacerdote Celebrante',
                      value: renderMinistroDetalle(
                        detailRecord.ministro,
                        detailRecord.ministroExterno,
                      ),
                    },
                    {
                      label: 'Párroco que Certifica',
                      value: detailRecord.parroco
                        ? `${detailRecord.parroco.titulo} ${detailRecord.parroco.nombres} ${detailRecord.parroco.apellidos}`
                        : null,
                    },
                  ],
                },
                {
                  title: 'Nacimiento y Filiación',
                  icon: <UserOutlined />,
                  fields: [
                    {
                      label: 'Fecha de Nacimiento',
                      value: detailRecord.persona.fechaNacimiento
                        ? dayjs(detailRecord.persona.fechaNacimiento).format(
                            'DD [de] MMMM [de] YYYY',
                          )
                        : null,
                    },
                    { label: 'Lugar de Nacimiento', value: detailRecord.persona.lugarNacimiento },
                    {
                      label: 'Padre',
                      value: detailRecord.persona.padre
                        ? `${detailRecord.persona.padre.apellidos} ${detailRecord.persona.padre.nombres}`
                        : null,
                    },
                    {
                      label: 'Madre',
                      value: detailRecord.persona.madre
                        ? `${detailRecord.persona.madre.apellidos} ${detailRecord.persona.madre.nombres}`
                        : null,
                    },
                  ],
                },
                {
                  title: 'Datos del Registro Civil',
                  icon: <BankOutlined />,
                  fields: [
                    { label: 'Año', value: detailRecord.rcAnio, span: 6 },
                    { label: 'Tomo', value: detailRecord.rcTomo, span: 6 },
                    { label: 'Folio R.C.', value: detailRecord.rcFolio, span: 6 },
                    { label: 'Acta R.C.', value: detailRecord.rcActa, span: 6 },
                    { label: 'Parroquia Civil / Cantón', value: detailRecord.rcParroquia, span: 24 },
                  ],
                },
                {
                  title: 'Observaciones y Arancel',
                  icon: <FileTextOutlined />,
                  fields: [
                    { label: 'Observaciones / Nota Marginal', value: detailRecord.notaMarginal, span: 24 },
                    {
                      label: 'Estado de Pago / Arancel',
                      value: detailRecord.pago ? (
                        <Tag
                          icon={<DollarOutlined />}
                          color={
                            detailRecord.pago.estado === 'PAGADO'
                              ? 'green'
                              : detailRecord.pago.estado === 'EXONERADO'
                                ? 'gold'
                                : 'red'
                          }
                        >
                          {detailRecord.pago.estado} — ${Number(detailRecord.pago.monto).toFixed(2)}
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

      <CertificadoPreviewModal
        target={certRecord ? { tipo: 'DEFUNCION', record: certRecord } : null}
        onClose={() => setCertRecord(null)}
        parrocos={parrocos}
        configParroquia={configParroquia}
      />
    </div>
  );
}
