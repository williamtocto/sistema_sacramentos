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
  BookOutlined,
  DeleteOutlined,
  DollarOutlined,
  EditOutlined,
  FileTextOutlined,
  FireOutlined,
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
  configuracionApi,
  confirmacionesApi,
  getApiErrorMessage,
  parrocosApi,
} from '../api/client';
import type {
  ConfiguracionParroquia,
  Confirmacion,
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

export default function ConfirmacionesPage() {
  const [form] = Form.useForm();
  const [registros, setRegistros] = useState<Confirmacion[]>([]);
  const [parrocos, setParrocos] = useState<Parroco[]>([]);
  const [aranceles, setAranceles] = useState<TipoArancel[]>([]);
  const [configParroquia, setConfigParroquia] = useState<ConfiguracionParroquia | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [libroFilter, setLibroFilter] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Confirmacion | null>(null);
  const [detailRecord, setDetailRecord] = useState<Confirmacion | null>(null);
  const [certRecord, setCertRecord] = useState<Confirmacion | null>(null);
  const [selectedPersona, setSelectedPersona] = useState<Persona | null>(null);
  const [incluirPago, setIncluirPago] = useState(true);

  const requestIdRef = useRef(0);
  const isFirstRender = useRef(true);

  const cargarDatos = async (q = searchText, libro = libroFilter) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    try {
      const data = await confirmacionesApi.list({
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
      // Silencioso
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
    const arancelConf = aranceles.find((a) => a.categoria === 'CONFIRMACION');

    form.setFieldsValue({
      iglesia: configParroquia?.iglesiaPorDefecto || 'SAN PEDRO DE SAYAUSÍ',
      lugarConfirmacion: configParroquia?.parroquiaCivil || 'SAYAUSÍ',
      parrocoId: parrocoActual?.id,
      padrinos: [{ rol: 'PADRINO' }],
      pago: {
        tipoArancelId: arancelConf?.id,
        estado: 'PAGADO',
        monto: arancelConf ? Number(arancelConf.valor) : 15,
        metodoPago: 'EFECTIVO',
        fechaPago: dayjs(),
      },
    });
    setDrawerOpen(true);
  };

  const abrirEditar = (record: Confirmacion) => {
    setEditingRecord(record);
    setSelectedPersona(record.persona);
    setIncluirPago(Boolean(record.pago));
    form.resetFields();

    form.setFieldsValue({
      libro: record.libro,
      pagina: record.pagina,
      numeroActa: record.numeroActa,
      iglesia: record.iglesia,
      lugarConfirmacion: record.lugarConfirmacion,
      fechaConfirmacion: record.fechaConfirmacion ? dayjs(record.fechaConfirmacion) : null,
      ministroId: record.ministroId,
      obispoMinistro: record.obispoMinistro,
      parrocoId: record.parrocoId,
      iglesiaBautizo: record.iglesiaBautizo,
      lugarBautizo: record.lugarBautizo,
      fechaBautizoRef: record.fechaBautizoRef ? dayjs(record.fechaBautizoRef) : null,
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
        // Auto-completar datos de Bautizo si ya existe en BD
        ...(persona.bautizo
          ? {
              iglesiaBautizo: persona.bautizo.iglesia,
              lugarBautizo: persona.bautizo.lugarBautizo,
              fechaBautizoRef: persona.bautizo.fechaBautizo
                ? dayjs(persona.bautizo.fechaBautizo)
                : null,
            }
          : {}),
      });
    } else {
      form.setFieldsValue({
        padreId: null,
        madreId: null,
        iglesiaBautizo: undefined,
        lugarBautizo: undefined,
        fechaBautizoRef: null,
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
    if (!editingRecord && selectedPersona?.confirmacion) {
      message.error('Esta persona ya tiene registrada su Confirmación.');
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
        pagina: values.pagina,
        numeroActa: values.numeroActa,
        iglesia: values.iglesia,
        lugarConfirmacion: values.lugarConfirmacion,
        fechaConfirmacion: values.fechaConfirmacion.format('YYYY-MM-DD'),
        ministroId: values.ministroId ?? null,
        obispoMinistro: values.ministroId ? null : values.obispoMinistro || null,
        parrocoId: values.parrocoId ?? null,
        iglesiaBautizo: values.iglesiaBautizo || null,
        lugarBautizo: values.lugarBautizo || null,
        fechaBautizoRef: values.fechaBautizoRef
          ? values.fechaBautizoRef.format('YYYY-MM-DD')
          : null,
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
        await confirmacionesApi.update(editingRecord.id, payload);
        message.success('Acta de Confirmación actualizada.');
      } else {
        await confirmacionesApi.create(payload);
        message.success('Confirmación registrada correctamente.');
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
      await confirmacionesApi.remove(id);
      message.success('Registro de Confirmación eliminado.');
      cargarDatos();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    }
  };

  const columns: ColumnsType<Confirmacion> = [
    {
      title: 'Libro / Pág. / Acta',
      key: 'libro',
      width: 165,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>Libro {r.libro}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Pág. {r.pagina} · Acta {r.numeroActa}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Confirmado',
      key: 'persona',
      width: 270,
      render: (_, r) => (
        <Space direction="vertical" size={2} style={{ width: '100%' }}>
          <Text strong style={{ display: 'block', wordBreak: 'normal', whiteSpace: 'normal' }}>
            {r.persona.apellidos} {r.persona.nombres}
          </Text>
          <Space size={6} wrap>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {r.persona.cedula ? `CI: ${r.persona.cedula}` : 'Sin cédula (histórico)'}
            </Text>
            {r.persona.bautizo && <Tag color="blue" style={{ margin: 0 }}>Bautizo</Tag>}
            {r.persona.comunion && <Tag color="green" style={{ margin: 0 }}>Comunión</Tag>}
          </Space>
        </Space>
      ),
    },
    {
      title: 'Fecha Confirmación',
      dataIndex: 'fechaConfirmacion',
      key: 'fechaConfirmacion',
      width: 140,
      render: (val: string) => dayjs(val).format('DD/MM/YYYY'),
    },
    {
      title: 'Obispo / Ministro',
      key: 'obispo',
      responsive: ['md'],
      render: (_, r) =>
        r.ministro
          ? `${r.ministro.titulo} ${r.ministro.nombres} ${r.ministro.apellidos}`
          : r.obispoMinistro || '—',
    },
    {
      title: 'Padrino(s)',
      key: 'padrinos',
      responsive: ['lg'],
      render: (_, r) =>
        r.padrinos.length > 0
          ? r.padrinos.map((p) => `${p.persona.apellidos} ${p.persona.nombres}`).join(', ')
          : '—',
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
          <Tooltip title="Ver / Imprimir Certificado de Confirmación">
            <Button size="small" icon={<PrinterOutlined />} onClick={() => setCertRecord(r)} />
          </Tooltip>
          <Tooltip title="Editar">
            <Button size="small" icon={<EditOutlined />} onClick={() => abrirEditar(r)} />
          </Tooltip>
          <Popconfirm
            title="¿Eliminar este registro de Confirmación?"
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
            Libro de Confirmaciones
          </Title>
          <Text type="secondary">
            Vincula automáticamente el Bautizo previo si el confirmando ya está registrado en la parroquia
          </Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} size="large" onClick={abrirNuevo}>
          Nueva Confirmación
        </Button>
      </div>

      <Card>
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} md={14}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Buscar por cédula, apellidos, nombres, página o acta..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onPressEnter={() => cargarDatos(searchText, libroFilter)}
            />
          </Col>
          <Col xs={12} md={5}>
            <Input
              allowClear
              placeholder="Filtrar por Libro (ej. 1)"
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

        <Table<Confirmacion>
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={registros}
          scroll={{ x: 1140 }}
          rowClassName={() => 'clickable-table-row'}
          onRow={(record) => ({
            onClick: () => setDetailRecord(record),
          })}
          pagination={{ pageSize: 10, showTotal: (t) => `${t} registros de confirmación` }}
        />
      </Card>

      <Drawer
        title={
          editingRecord
            ? `Editar Confirmación #${editingRecord.id}`
            : 'Registrar Confirmación'
        }
        width={820}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        destroyOnClose
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>Cancelar</Button>
            <Button type="primary" loading={saving} onClick={() => form.submit()}>
              {editingRecord ? 'Actualizar' : 'Guardar Confirmación'}
            </Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical" onFinish={handleGuardar}>
          <Divider orientation="left" style={{ marginTop: 0 }}>
            1. Datos del Confirmando
          </Divider>
          <PersonaPrincipalSection
            selectedPersona={selectedPersona}
            onSelectPersona={handleSeleccionarPersonaExistente}
            isEditing={Boolean(editingRecord)}
            sacramentoActual="CONFIRMACION"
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
                <Input placeholder="Ej. 1" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="pagina"
                label="Página"
                rules={[{ required: true, message: 'Ingrese la página.' }]}
              >
                <Input placeholder="Ej. 127" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="numeroActa"
                label="Acta"
                rules={[{ required: true, message: 'Ingrese el acta.' }]}
              >
                <Input placeholder="Ej. 1" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="fechaConfirmacion"
                label="Fecha de Confirmación"
                rules={[{ required: true, message: 'Seleccione la fecha.' }]}
              >
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="iglesia" label="Iglesia de Confirmación">
                <Input placeholder="Ej. SAN PEDRO DE SAYAUSÍ" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="lugarConfirmacion" label="Lugar">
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
                textFieldName="obispoMinistro"
                label="Obispo / Ministro Delegado"
                selectPlaceholder="Seleccione ministro del catálogo"
                textPlaceholder="Ej. MONS. MARCOS PÉREZ CAICEDO"
                defaultEmptyMode="externo"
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

          <Divider orientation="left">4. Referencia de Bautizo Previo</Divider>
          <Row gutter={16}>
            <Col xs={24} sm={9}>
              <Form.Item name="iglesiaBautizo" label="Iglesia donde fue Bautizado">
                <Input placeholder="Se auto-completa si ya está bautizado en el sistema" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="lugarBautizo" label="Lugar de Bautizo">
                <Input placeholder="Ej. SAYAUSÍ / CUENCA" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={7}>
              <Form.Item name="fechaBautizoRef" label="Fecha de Bautizo">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">5. Padrino / Madrina de Confirmación</Divider>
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
                          placeholder="Buscar o registrar padrino/madrina..."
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
                {fields.length < 2 && (
                  <Form.Item>
                    <Button
                      type="dashed"
                      onClick={() => add({ rol: 'PADRINO' })}
                      block
                      icon={<PlusOutlined />}
                    >
                      Agregar Padrino / Madrina
                    </Button>
                  </Form.Item>
                )}
              </>
            )}
          </Form.List>

          <Divider orientation="left">6. Nota Marginal y Pago</Divider>
          <Form.Item name="notaMarginal" label="Nota Marginal / Observaciones">
            <Input.TextArea
              rows={2}
              placeholder="Ej. El Padre delegado por Mons..."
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
        printLabel="Certificado"
        onDelete={
          detailRecord
            ? async () => {
                const id = detailRecord.id;
                setDetailRecord(null);
                await handleEliminar(id);
              }
            : undefined
        }
        deleteConfirmTitle="¿Eliminar este registro de Confirmación?"
        badgeText="CONFIRMACIÓN"
        badgeColor="purple"
        title={
          detailRecord
            ? `${detailRecord.persona.apellidos} ${detailRecord.persona.nombres}`
            : ''
        }
        subtitle={
          detailRecord
            ? `Libro ${detailRecord.libro} · Página ${detailRecord.pagina} · Acta ${detailRecord.numeroActa}`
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
              {detailRecord.persona.bautizo && <Tag color="blue">Con Bautizo</Tag>}
              {detailRecord.persona.comunion && <Tag color="green">Con Comunión</Tag>}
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
                  icon: <FireOutlined />,
                  fields: [
                    {
                      label: 'Fecha de Confirmación',
                      value: dayjs(detailRecord.fechaConfirmacion).format('DD [de] MMMM [de] YYYY'),
                    },
                    {
                      label: 'Obispo / Ministro Delegado',
                      value: renderMinistroDetalle(
                        detailRecord.ministro,
                        detailRecord.obispoMinistro,
                      ),
                    },
                    {
                      label: 'Iglesia / Templo',
                      value: detailRecord.iglesia,
                    },
                    {
                      label: 'Lugar de Confirmación',
                      value: detailRecord.lugarConfirmacion,
                    },
                    {
                      label: 'Párroco que Certifica',
                      value: detailRecord.parroco
                        ? `${detailRecord.parroco.titulo} ${detailRecord.parroco.nombres} ${detailRecord.parroco.apellidos}`
                        : null,
                    },
                    {
                      label: 'Ubicación en Libro',
                      value: `Libro ${detailRecord.libro} · Pág. ${detailRecord.pagina} · Acta ${detailRecord.numeroActa}`,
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
                  title: 'Referencia de Bautizo Previo',
                  icon: <BookOutlined />,
                  fields: [
                    {
                      label: 'Iglesia de Bautizo',
                      value:
                        detailRecord.iglesiaBautizo || detailRecord.persona.bautizo?.iglesia,
                    },
                    {
                      label: 'Lugar de Bautizo',
                      value:
                        detailRecord.lugarBautizo || detailRecord.persona.bautizo?.lugarBautizo,
                    },
                    {
                      label: 'Fecha de Bautizo',
                      value:
                        detailRecord.fechaBautizoRef || detailRecord.persona.bautizo?.fechaBautizo
                          ? dayjs(
                              detailRecord.fechaBautizoRef ||
                                detailRecord.persona.bautizo?.fechaBautizo,
                            ).format('DD [de] MMMM [de] YYYY')
                          : null,
                    },
                    {
                      label: 'Acta de Bautizo en Sistema',
                      value: detailRecord.persona.bautizo
                        ? `Libro ${detailRecord.persona.bautizo.libro} · Folio ${detailRecord.persona.bautizo.folio} · Acta ${detailRecord.persona.bautizo.numeroActa}`
                        : 'Bautizo externo o no vinculado',
                    },
                  ],
                },
                {
                  title: 'Padrino / Madrina de Confirmación',
                  icon: <TeamOutlined />,
                  customContent:
                    detailRecord.padrinos.length > 0 ? (
                      <Space wrap size={[8, 8]}>
                        {detailRecord.padrinos.map((p) => (
                          <Tag
                            key={p.id}
                            color={p.rol === 'MADRINA' ? 'magenta' : 'purple'}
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
        target={certRecord ? { tipo: 'CONFIRMACION', record: certRecord } : null}
        onClose={() => setCertRecord(null)}
        parrocos={parrocos}
        configParroquia={configParroquia}
      />
    </div>
  );
}
