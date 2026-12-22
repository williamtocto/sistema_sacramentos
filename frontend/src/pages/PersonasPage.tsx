import React, { useEffect, useRef, useState } from 'react';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  BookOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getApiErrorMessage, personasApi } from '../api/client';
import type { Persona } from '../types/sacramentos';
import { createCedulaFormRule } from '../utils/cedula';
import { PersonaPicker } from '../components/PersonaPicker';
import { FichaDetalleModal } from '../components/FichaDetalleModal';

const { Title, Text } = Typography;

export default function PersonasPage() {
  const [form] = Form.useForm();
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Persona | null>(null);
  const [detailRecord, setDetailRecord] = useState<Persona | null>(null);

  const requestIdRef = useRef(0);
  const isFirstRender = useRef(true);

  const cargar = async (q = searchText) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    try {
      const data = await personasApi.list(q.trim() || undefined, 100);
      if (reqId === requestIdRef.current) {
        setPersonas(data);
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

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      cargar(searchText);
      return;
    }
    const timer = setTimeout(() => {
      cargar(searchText);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchText]);

  const abrirNuevo = () => {
    setEditing(null);
    form.resetFields();
    setModalOpen(true);
  };

  const abrirEditar = (p: Persona) => {
    setEditing(p);
    form.setFieldsValue({
      cedula: p.cedula,
      apellidos: p.apellidos,
      nombres: p.nombres,
      fechaNacimiento: p.fechaNacimiento ? dayjs(p.fechaNacimiento) : null,
      lugarNacimiento: p.lugarNacimiento,
      sexo: p.sexo,
      telefono: p.telefono,
      direccion: p.direccion,
      padreId: p.padreId,
      madreId: p.madreId,
    });
    setModalOpen(true);
  };

  const handleGuardar = async (values: Record<string, any>) => {
    setSaving(true);
    try {
      const payload = {
        cedula: values.cedula || null,
        apellidos: values.apellidos,
        nombres: values.nombres,
        fechaNacimiento: values.fechaNacimiento
          ? values.fechaNacimiento.format('YYYY-MM-DD')
          : null,
        lugarNacimiento: values.lugarNacimiento || null,
        sexo: values.sexo || null,
        telefono: values.telefono || null,
        direccion: values.direccion || null,
        padreId: values.padreId ?? null,
        madreId: values.madreId ?? null,
      };

      if (editing) {
        await personasApi.update(editing.id, payload);
        message.success('Datos de la persona actualizados.');
      } else {
        await personasApi.create(payload);
        message.success('Persona registrada en el directorio único.');
      }

      setModalOpen(false);
      cargar();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleEliminar = async (id: number) => {
    try {
      await personasApi.remove(id);
      message.success('Persona eliminada.');
      cargar();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    }
  };

  const columns: ColumnsType<Persona> = [
    {
      title: 'Cédula',
      dataIndex: 'cedula',
      key: 'cedula',
      width: 140,
      render: (val: string | null) =>
        val ? <Text code>{val}</Text> : <Tag>Sin cédula</Tag>,
    },
    {
      title: 'Apellidos y Nombres',
      key: 'nombre',
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>
            {r.apellidos} {r.nombres}
          </Text>
          {r.lugarNacimiento && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              Nac.: {r.lugarNacimiento}
              {r.fechaNacimiento ? ` (${dayjs(r.fechaNacimiento).format('DD/MM/YYYY')})` : ''}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Sacramentos Vinculados',
      key: 'sacramentos',
      render: (_, r) => {
        const tieneMatrimonio =
          (r.matrimoniosComoEsposo?.length ?? 0) + (r.matrimoniosComoEsposa?.length ?? 0) > 0;
        return (
          <Space wrap size={4}>
            {r.bautizo && (
              <Tag color="blue">
                Bautizo (L.{r.bautizo.libro} A.{r.bautizo.numeroActa})
              </Tag>
            )}
            {r.comunion && (
              <Tag color="green">
                Comunión (L.{r.comunion.libro} A.{r.comunion.numeroActa})
              </Tag>
            )}
            {r.confirmacion && (
              <Tag color="purple">
                Confirmación (L.{r.confirmacion.libro} A.{r.confirmacion.numeroActa})
              </Tag>
            )}
            {tieneMatrimonio && <Tag color="magenta">Matrimonio</Tag>}
            {r.defuncion && (
              <Tag color="default">
                Defunción (L.{r.defuncion.libro} A.{r.defuncion.numeroActa})
              </Tag>
            )}
            {!r.bautizo &&
              !r.comunion &&
              !r.confirmacion &&
              !tieneMatrimonio &&
              !r.defuncion && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Familiar / Padrino
                </Text>
              )}
          </Space>
        );
      },
    },
    {
      title: 'Padres',
      key: 'padres',
      responsive: ['lg'],
      render: (_, r) => (
        <Space direction="vertical" size={0} style={{ fontSize: 12 }}>
          {r.padre && <span>P: {r.padre.apellidos} {r.padre.nombres}</span>}
          {r.madre && <span>M: {r.madre.apellidos} {r.madre.nombres}</span>}
          {!r.padre && !r.madre && '—'}
        </Space>
      ),
    },
    {
      title: 'Acciones',
      key: 'acciones',
      width: 100,
      render: (_, r) => (
        <Space size="small" onClick={(e) => e.stopPropagation()}>
          <Button size="small" icon={<EditOutlined />} onClick={() => abrirEditar(r)} />
          <Popconfirm
            title="¿Eliminar esta persona?"
            description="No se puede eliminar si ya está vinculada a un sacramento."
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
            Directorio Único de Personas
          </Title>
          <Text type="secondary">
            Entidad central normalizada: cada persona se registra una sola vez con validación estricta de cédula ecuatoriana
          </Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} size="large" onClick={abrirNuevo}>
          Nueva Persona
        </Button>
      </div>

      <Card>
        <Row gutter={12} style={{ marginBottom: 16 }}>
          <Col xs={24} md={18}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Buscar por cédula, apellidos o nombres..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onPressEnter={() => cargar(searchText)}
            />
          </Col>
          <Col xs={24} md={6}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => cargar(searchText)}>
                Buscar
              </Button>
              <Button
                icon={<ReloadOutlined />}
                onClick={() => {
                  setSearchText('');
                  cargar('');
                }}
              />
            </Space>
          </Col>
        </Row>

        <Table<Persona>
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={personas}
          scroll={{ x: 800 }}
          rowClassName={() => 'clickable-table-row'}
          onRow={(record) => ({
            onClick: () => setDetailRecord(record),
          })}
          pagination={{ pageSize: 12, showTotal: (t) => `${t} personas registradas` }}
        />
      </Card>

      <Modal
        title={editing ? `Editar Persona #${editing.id}` : 'Registrar Nueva Persona'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        okText={editing ? 'Actualizar' : 'Guardar'}
        cancelText="Cancelar"
        confirmLoading={saving}
        width={680}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleGuardar}>
          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="cedula"
                label="Cédula Ecuatoriana"
                tooltip="Opcional únicamente para registros históricos antiguos."
                validateTrigger="onBlur"
                rules={[
                  createCedulaFormRule({
                    checkBackend: true,
                    excludePersonaId: editing?.id ?? null,
                  }),
                ]}
              >
                <Input placeholder="Ej. 0104567890" maxLength={11} autoComplete="off" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="apellidos"
                label="Apellidos"
                rules={[{ required: true, message: 'Ingrese los apellidos.' }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="nombres"
                label="Nombres"
                rules={[{ required: true, message: 'Ingrese los nombres.' }]}
              >
                <Input />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item name="fechaNacimiento" label="Fecha de Nacimiento">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={10}>
              <Form.Item name="lugarNacimiento" label="Lugar de Nacimiento">
                <Input placeholder="Ej. SAYAUSÍ, CUENCA" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={6}>
              <Form.Item name="sexo" label="Sexo">
                <Select
                  allowClear
                  options={[
                    { value: 'MASCULINO', label: 'Masculino' },
                    { value: 'FEMENINO', label: 'Femenino' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item name="padreId" label="Padre">
                <PersonaPicker initialPersona={editing?.padre} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="madreId" label="Madre">
                <PersonaPicker initialPersona={editing?.madre} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={10}>
              <Form.Item name="telefono" label="Teléfono">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={14}>
              <Form.Item name="direccion" label="Dirección">
                <Input />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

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
        onDelete={
          detailRecord
            ? async () => {
                const id = detailRecord.id;
                setDetailRecord(null);
                await handleEliminar(id);
              }
            : undefined
        }
        deleteConfirmTitle="¿Eliminar esta persona del directorio?"
        badgeText="FICHA DE PERSONA"
        badgeColor="cyan"
        editLabel="Editar Persona"
        title={
          detailRecord ? `${detailRecord.apellidos} ${detailRecord.nombres}` : ''
        }
        subtitle={
          detailRecord?.cedula
            ? `Cédula de Ciudadanía: ${detailRecord.cedula}`
            : 'Registro histórico sin cédula asignada'
        }
        tags={
          detailRecord ? (
            <>
              {detailRecord.bautizo && <Tag color="blue">Bautizado</Tag>}
              {detailRecord.comunion && <Tag color="green">Primera Comunión</Tag>}
              {detailRecord.confirmacion && <Tag color="purple">Confirmado</Tag>}
              {!detailRecord.bautizo &&
                !detailRecord.comunion &&
                !detailRecord.confirmacion && <Tag>Familiar / Padrino</Tag>}
            </>
          ) : null
        }
        sections={
          detailRecord
            ? [
                {
                  title: 'Información Personal',
                  icon: <UserOutlined />,
                  fields: [
                    { label: 'Apellidos', value: detailRecord.apellidos },
                    { label: 'Nombres', value: detailRecord.nombres },
                    {
                      label: 'Fecha de Nacimiento',
                      value: detailRecord.fechaNacimiento
                        ? dayjs(detailRecord.fechaNacimiento).format('DD [de] MMMM [de] YYYY')
                        : null,
                    },
                    { label: 'Lugar de Nacimiento', value: detailRecord.lugarNacimiento },
                    {
                      label: 'Sexo',
                      value:
                        detailRecord.sexo === 'MASCULINO'
                          ? 'Masculino'
                          : detailRecord.sexo === 'FEMENINO'
                            ? 'Femenino'
                            : null,
                    },
                    { label: 'Teléfono', value: detailRecord.telefono },
                    { label: 'Dirección', value: detailRecord.direccion, span: 24 },
                  ],
                },
                {
                  title: 'Filiación (Padres)',
                  icon: <TeamOutlined />,
                  fields: [
                    {
                      label: 'Padre (Papá)',
                      value: detailRecord.padre
                        ? `${detailRecord.padre.apellidos} ${detailRecord.padre.nombres}`
                        : null,
                    },
                    {
                      label: 'Madre (Mamá)',
                      value: detailRecord.madre
                        ? `${detailRecord.madre.apellidos} ${detailRecord.madre.nombres}`
                        : null,
                    },
                  ],
                },
                {
                  title: 'Historial Sacramental en la Parroquia',
                  icon: <BookOutlined />,
                  fields: [
                    {
                      label: 'Bautizo',
                      value: detailRecord.bautizo
                        ? `Libro ${detailRecord.bautizo.libro} · Folio ${detailRecord.bautizo.folio} · Acta ${detailRecord.bautizo.numeroActa} (${dayjs(detailRecord.bautizo.fechaBautizo).format('DD/MM/YYYY')})`
                        : 'No registrado',
                      span: 24,
                    },
                    {
                      label: 'Primera Comunión',
                      value: detailRecord.comunion
                        ? `Libro ${detailRecord.comunion.libro} · Pág. ${detailRecord.comunion.pagina} · Acta ${detailRecord.comunion.numeroActa} (${dayjs(detailRecord.comunion.fechaComunion).format('DD/MM/YYYY')})`
                        : 'No registrada',
                      span: 24,
                    },
                    {
                      label: 'Confirmación',
                      value: detailRecord.confirmacion
                        ? `Libro ${detailRecord.confirmacion.libro} · Pág. ${detailRecord.confirmacion.pagina} · Acta ${detailRecord.confirmacion.numeroActa} (${dayjs(detailRecord.confirmacion.fechaConfirmacion).format('DD/MM/YYYY')})`
                        : 'No registrada',
                      span: 24,
                    },
                  ],
                },
              ]
            : []
        }
      />
    </div>
  );
}
