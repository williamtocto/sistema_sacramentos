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
  FileTextOutlined,
  MinusCircleOutlined,
  PlusOutlined,
  PrinterOutlined,
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  bautizosApi,
  configuracionApi,
  getApiErrorMessage,
  parrocosApi,
} from '../api/client';
import type {
  Bautizo,
  ConfiguracionParroquia,
  Parroco,
  Persona,
  RolParticipante,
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

export default function BautizosPage() {
  const [form] = Form.useForm();
  const [registros, setRegistros] = useState<Bautizo[]>([]);
  const [parrocos, setParrocos] = useState<Parroco[]>([]);
  const [aranceles, setAranceles] = useState<TipoArancel[]>([]);
  const [configParroquia, setConfigParroquia] = useState<ConfiguracionParroquia | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [libroFilter, setLibroFilter] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Bautizo | null>(null);
  const [detailRecord, setDetailRecord] = useState<Bautizo | null>(null);
  const [certRecord, setCertRecord] = useState<Bautizo | null>(null);
  const [selectedPersona, setSelectedPersona] = useState<Persona | null>(null);
  const [incluirPago, setIncluirPago] = useState(true);

  const requestIdRef = useRef(0);
  const isFirstRender = useRef(true);

  const cargarDatos = async (q = searchText, libro = libroFilter) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    try {
      const data = await bautizosApi.list({
        ...(q.trim() ? { q: q.trim() } : {}),
        ...(libro.trim() ? { libro: libro.trim() } : {}),
      });
      if (reqId === requestIdRef.current) {
        setRegistros(data);
      }
    } catch (err) {
      if (reqId === requestIdRef.current) {
        message.error(getApiErrorMessage(err));
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  const cargarCatalogos = async () => {
    try {
      const [listaParrocos, listaAranceles, conf] = await Promise.all([
        parrocosApi.list({ soloActivos: true }),
        configuracionApi.listAranceles({ soloActivos: true }),
        configuracionApi.getParroquia(),
      ]);
      setParrocos(listaParrocos);
      setAranceles(listaAranceles);
      setConfigParroquia(conf);
    } catch {
      // Silencioso si backend aún no responde
    }
  };

  useEffect(() => {
    cargarCatalogos();
  }, []);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      cargarDatos(searchText, libroFilter);
      return;
    }
    const timer = setTimeout(() => {
      cargarDatos(searchText, libroFilter);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchText, libroFilter]);

  const abrirNuevo = () => {
    setEditingRecord(null);
    setSelectedPersona(null);
    setIncluirPago(true);
    form.resetFields();

    const parrocoActual = parrocos.find((p) => p.esParrocoActual) ?? parrocos[0];
    const arancelBautizo = aranceles.find((a) => a.categoria === 'BAUTIZO');

    form.setFieldsValue({
      iglesia: configParroquia?.iglesiaPorDefecto || 'SAN PEDRO DE SAYAUSÍ',
      lugarBautizo: configParroquia?.parroquiaCivil || 'SAYAUSÍ',
      ministroId: parrocoActual?.id,
      parrocoId: parrocoActual?.id,
      padrinos: [{ rol: 'PADRINO' }, { rol: 'MADRINA' }],
      pago: {
        tipoArancelId: arancelBautizo?.id,
        estado: 'PAGADO',
        monto: arancelBautizo ? Number(arancelBautizo.valor) : 15,
        metodoPago: 'EFECTIVO',
        fechaPago: dayjs(),
      },
    });
    setDrawerOpen(true);
  };

  const abrirEditar = (record: Bautizo) => {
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
      lugarBautizo: record.lugarBautizo,
      fechaBautizo: record.fechaBautizo ? dayjs(record.fechaBautizo) : null,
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
      padrinos: record.padrinos.map((p) => ({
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
    setDrawerOpen(true);
  };

  const handleSeleccionarPersonaExistente = (persona: Persona | null) => {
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
    if (!editingRecord && selectedPersona?.bautizo) {
      message.error('Esta persona ya tiene un acta de Bautizo registrada.');
      return;
    }

    setSaving(true);
    try {
      const padrinosValidos = (values.padrinos || [])
        .filter((p: { personaId?: number }) => Boolean(p?.personaId))
        .map((p: { personaId: number; rol?: RolParticipante }, idx: number) => ({
          personaId: p.personaId,
          rol: p.rol || 'PADRINO',
          orden: idx + 1,
        }));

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
        lugarBautizo: values.lugarBautizo,
        fechaBautizo: values.fechaBautizo.format('YYYY-MM-DD'),
        ministroId: values.ministroId ?? null,
        ministroExterno: values.ministroId ? null : values.ministroExterno || null,
        parrocoId: values.parrocoId ?? null,
        padrinos: padrinosValidos,
        notaMarginal: values.notaMarginal || null,
        pago: incluirPago && values.pago
          ? {
            tipoArancelId: values.pago.tipoArancelId ?? null,
            estado: values.pago.estado,
            monto: Number(values.pago.monto ?? 0),
            metodoPago: values.pago.estado === 'EXONERADO' ? null : values.pago.metodoPago,
            numeroRecibo: values.pago.numeroRecibo || null,
            fechaPago: values.pago.fechaPago
              ? values.pago.fechaPago.format('YYYY-MM-DD')
              : null,
            motivoExoneracion: values.pago.motivoExoneracion || null,
          }
          : null,
      };

      if (editingRecord) {
        await bautizosApi.update(editingRecord.id, payload);
        message.success('Acta de bautizo actualizada correctamente.');
      } else {
        await bautizosApi.create(payload);
        message.success('Acta de bautizo registrada correctamente.');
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
      await bautizosApi.remove(id);
      message.success('Acta de bautizo eliminada.');
      cargarDatos();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    }
  };

  const columns: ColumnsType<Bautizo> = [
    {
      title: 'Libro / Folio / Acta',
      key: 'libro',
      width: 165,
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
      title: 'Bautizado',
      key: 'persona',
      width: 260,
      render: (_, r) => (
        <Space direction="vertical" size={2} style={{ width: '100%' }}>
          <Text strong style={{ display: 'block', wordBreak: 'normal', whiteSpace: 'normal' }}>
            {r.persona.apellidos} {r.persona.nombres}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.persona.cedula ? `CI: ${r.persona.cedula}` : 'Sin cédula (histórico)'}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Fecha Bautizo',
      dataIndex: 'fechaBautizo',
      key: 'fechaBautizo',
      width: 125,
      render: (val: string) => dayjs(val).format('DD/MM/YYYY'),
    },
    {
      title: 'Padres',
      key: 'padres',
      responsive: ['lg'],
      render: (_, r) => (
        <Space direction="vertical" size={0} style={{ fontSize: 12 }}>
          <span>
            <Text type="secondary">P:</Text>{' '}
            {r.persona.padre ? `${r.persona.padre.apellidos} ${r.persona.padre.nombres}` : '—'}
          </span>
          <span>
            <Text type="secondary">M:</Text>{' '}
            {r.persona.madre ? `${r.persona.madre.apellidos} ${r.persona.madre.nombres}` : '—'}
          </span>
        </Space>
      ),
    },
    {
      title: 'Celebrante',
      key: 'ministro',
      responsive: ['md'],
      render: (_, r) =>
        r.ministro
          ? `${r.ministro.titulo} ${r.ministro.nombres} ${r.ministro.apellidos}`
          : r.ministroExterno || '—',
    },
    {
      title: 'Pago',
      key: 'pago',
      width: 125,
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
          <Tooltip title="Ver / Imprimir Fe de Bautismo">
            <Button size="small" icon={<PrinterOutlined />} onClick={() => setCertRecord(r)} />
          </Tooltip>
          <Tooltip title="Editar">
            <Button size="small" icon={<EditOutlined />} onClick={() => abrirEditar(r)} />
          </Tooltip>
          <Popconfirm
            title="¿Eliminar esta acta de bautizo?"
            description="La persona seguirá existiendo en el directorio central."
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
            Libro de Bautizos
          </Title>
          <Text type="secondary">
            Registro parroquial normalizado con validación de cédula, Registro Civil, padrinos y arancel
          </Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} size="large" onClick={abrirNuevo}>
          Nuevo Bautizo
        </Button>
      </div>

      <Card>
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} md={14}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Buscar por cédula, apellidos, nombres, folio o acta..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onPressEnter={() => cargarDatos(searchText, libroFilter)}
            />
          </Col>
          <Col xs={12} md={5}>
            <Input
              allowClear
              placeholder="Filtrar por Libro (ej. 9)"
              value={libroFilter}
              onChange={(e) => setLibroFilter(e.target.value)}
              onPressEnter={() => cargarDatos(searchText, libroFilter)}
            />
          </Col>
          <Col xs={12} md={5}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button
                type="primary"
                icon={<SearchOutlined />}
                onClick={() => cargarDatos(searchText, libroFilter)}
              >
                Buscar
              </Button>
              <Button
                icon={<ReloadOutlined />}
                onClick={() => {
                  setSearchText('');
                  setLibroFilter('');
                  cargarDatos('', '');
                }}
              />
            </Space>
          </Col>
        </Row>

        <Table<Bautizo>
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={registros}
          scroll={{ x: 1100 }}
          rowClassName={() => 'clickable-table-row'}
          onRow={(record) => ({
            onClick: () => setDetailRecord(record),
          })}
          pagination={{ pageSize: 10, showTotal: (t) => `${t} actas de bautizo` }}
        />
      </Card>

      {/* Drawer de Ingreso y Edición */}
      <Drawer
        title={editingRecord ? `Editar Bautizo #${editingRecord.id}` : 'Registrar Nuevo Bautizo'}
        width={820}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        destroyOnClose
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>Cancelar</Button>
            <Button type="primary" loading={saving} onClick={() => form.submit()}>
              {editingRecord ? 'Actualizar Acta' : 'Guardar Bautizo'}
            </Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical" onFinish={handleGuardar}>
          <Divider orientation="left" style={{ marginTop: 0 }}>
            1. Datos de la Persona Bautizada
          </Divider>
          <PersonaPrincipalSection
            selectedPersona={selectedPersona}
            onSelectPersona={handleSeleccionarPersonaExistente}
            isEditing={Boolean(editingRecord)}
            sacramentoActual="BAUTIZO"
          />

          <Divider orientation="left">2. Filiación (Padres)</Divider>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item name="padreId" label="Padre (Papá)">
                <PersonaPicker
                  placeholder="Buscar o crear padre..."
                  initialPersona={selectedPersona?.padre ?? editingRecord?.persona.padre}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="madreId" label="Madre (Mamá)">
                <PersonaPicker
                  placeholder="Buscar o crear madre..."
                  initialPersona={selectedPersona?.madre ?? editingRecord?.persona.madre}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">3. Libro Parroquial y Celebración</Divider>
          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="libro"
                label="Libro"
                rules={[{ required: true, message: 'Ingrese el libro.' }]}
              >
                <Input placeholder="Ej. 9" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="folio"
                label="Folio"
                rules={[{ required: true, message: 'Ingrese el folio.' }]}
              >
                <Input placeholder="Ej. 209" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="numeroActa"
                label="Número / Acta"
                rules={[{ required: true, message: 'Ingrese el número de acta.' }]}
              >
                <Input placeholder="Ej. 622" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="fechaBautizo"
                label="Fecha de Bautizo"
                rules={[{ required: true, message: 'Seleccione la fecha de bautizo.' }]}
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
              <Form.Item name="lugarBautizo" label="Lugar del Bautizo">
                <Input placeholder="Ej. SAYAUSÍ" />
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

          <Divider orientation="left">4. Padrinos y Madrinas (hasta 4)</Divider>
          <Form.List name="padrinos">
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
                          placeholder={`Buscar o registrar padrino/madrina #${index + 1}...`}
                          initialPersona={editingRecord?.padrinos[index]?.persona}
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
                {fields.length < 4 && (
                  <Form.Item>
                    <Button
                      type="dashed"
                      onClick={() => add({ rol: 'PADRINO' })}
                      block
                      icon={<PlusOutlined />}
                    >
                      Agregar Padrino / Madrina ({fields.length}/4)
                    </Button>
                  </Form.Item>
                )}
              </>
            )}
          </Form.List>

          <Divider orientation="left">5. Datos del Registro Civil (Opcional)</Divider>
          <Row gutter={12}>
            <Col xs={12} sm={4}>
              <Form.Item name="rcAnio" label="Año">
                <Input placeholder="2024" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={4}>
              <Form.Item name="rcTomo" label="Tomo">
                <Input placeholder="2" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={4}>
              <Form.Item name="rcFolio" label="Folio R.C.">
                <Input placeholder="161" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={5}>
              <Form.Item name="rcActa" label="Acta R.C.">
                <Input placeholder="161" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={7}>
              <Form.Item name="rcParroquia" label="Parroquia Civil / Cantón">
                <Input placeholder="CUENCA / SAYAUSÍ" />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">6. Nota Marginal y Pago</Divider>
          <Form.Item name="notaMarginal" label="Nota Marginal / Observaciones">
            <Input.TextArea
              rows={2}
              placeholder="Ej. Contrajo matrimonio en la Parroquia San Pedro de Sayausí el..."
            />
          </Form.Item>

          <PagoFormSection
            form={form}
            aranceles={aranceles}
            incluirPago={incluirPago}
            onToggleIncluirPago={setIncluirPago}
          />
        </Form>
      </Drawer>

      {/* Ficha moderna de Detalle */}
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
        printLabel="Fe de Bautismo"
        onDelete={
          detailRecord
            ? async () => {
              const id = detailRecord.id;
              setDetailRecord(null);
              await handleEliminar(id);
            }
            : undefined
        }
        deleteConfirmTitle="¿Eliminar esta acta de bautizo?"
        badgeText="ACTA DE BAUTIZO"
        badgeColor="blue"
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
                title: 'Datos de la Celebración',
                icon: <BookOutlined />,
                fields: [
                  {
                    label: 'Fecha de Bautizo',
                    value: dayjs(detailRecord.fechaBautizo).format('DD [de] MMMM [de] YYYY'),
                  },
                  {
                    label: 'Iglesia / Templo',
                    value: detailRecord.iglesia,
                  },
                  {
                    label: 'Lugar del Bautizo',
                    value: detailRecord.lugarBautizo,
                  },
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
                  {
                    label: 'Ubicación en Libro',
                    value: `Libro ${detailRecord.libro} · Folio ${detailRecord.folio} · Acta ${detailRecord.numeroActa}`,
                  },
                ],
              },
              {
                title: 'Nacimiento y Filiación (Padres)',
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
                  {
                    label: 'Lugar de Nacimiento',
                    value: detailRecord.persona.lugarNacimiento,
                  },
                  {
                    label: 'Padre (Papá)',
                    value: detailRecord.persona.padre
                      ? `${detailRecord.persona.padre.apellidos} ${detailRecord.persona.padre.nombres}`
                      : null,
                  },
                  {
                    label: 'Madre (Mamá)',
                    value: detailRecord.persona.madre
                      ? `${detailRecord.persona.madre.apellidos} ${detailRecord.persona.madre.nombres}`
                      : null,
                  },
                ],
              },
              {
                title: 'Padrinos y Madrinas',
                icon: <TeamOutlined />,
                customContent:
                  detailRecord.padrinos.length > 0 ? (
                    <Space wrap size={[8, 8]}>
                      {detailRecord.padrinos.map((p) => (
                        <Tag
                          key={p.id}
                          color={p.rol === 'MADRINA' ? 'magenta' : 'blue'}
                          style={{ padding: '4px 10px', fontSize: 13 }}
                        >
                          <strong>{p.rol === 'MADRINA' ? 'Madrina' : 'Padrino'}:</strong>{' '}
                          {p.persona.apellidos} {p.persona.nombres}
                        </Tag>
                      ))}
                    </Space>
                  ) : (
                    <Text type="secondary">No se registraron padrinos.</Text>
                  ),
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
                title: 'Nota Marginal y Arancel',
                icon: <FileTextOutlined />,
                fields: [
                  {
                    label: 'Nota Marginal / Observaciones',
                    value: detailRecord.notaMarginal,
                    span: 24,
                  },
                  {
                    label: 'Estado de Pago / Arancel',
                    value: detailRecord.pago ? (
                      <Space wrap>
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
                        {detailRecord.pago.numeroRecibo && (
                          <Text type="secondary">
                            Recibo: {detailRecord.pago.numeroRecibo}
                          </Text>
                        )}
                        {detailRecord.pago.motivoExoneracion && (
                          <Text type="secondary">
                            Motivo: {detailRecord.pago.motivoExoneracion}
                          </Text>
                        )}
                      </Space>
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
        target={certRecord ? { tipo: 'BAUTIZO', record: certRecord } : null}
        onClose={() => setCertRecord(null)}
        parrocos={parrocos}
        configParroquia={configParroquia}
      />
    </div>
  );
}
