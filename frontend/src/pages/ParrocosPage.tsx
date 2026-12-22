import React, { useEffect, useRef, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  SearchOutlined,
  StarFilled,
  UserOutlined,
} from '@ant-design/icons';
import { getApiErrorMessage, parrocosApi } from '../api/client';
import type { Parroco } from '../types/sacramentos';
import { createCedulaFormRule } from '../utils/cedula';
import { FichaDetalleModal } from '../components/FichaDetalleModal';

const { Title, Text } = Typography;

export default function ParrocosPage() {
  const [form] = Form.useForm();
  const [parrocos, setParrocos] = useState<Parroco[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Parroco | null>(null);
  const [detailRecord, setDetailRecord] = useState<Parroco | null>(null);

  const requestIdRef = useRef(0);
  const isFirstRender = useRef(true);

  const cargar = async (q = searchText) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    try {
      const data = await parrocosApi.list({ q: q.trim() || undefined });
      if (reqId === requestIdRef.current) {
        setParrocos(data);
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
    form.setFieldsValue({
      titulo: 'Pbro.',
      comunidad: 'DIOCESANO',
      activo: true,
      esParrocoActual: false,
    });
    setModalOpen(true);
  };

  const abrirEditar = (record: Parroco) => {
    setEditing(record);
    form.setFieldsValue({
      cedula: record.cedula,
      titulo: record.titulo,
      apellidos: record.apellidos,
      nombres: record.nombres,
      comunidad: record.comunidad,
      telefono: record.telefono,
      observaciones: record.observaciones,
      esParrocoActual: record.esParrocoActual,
      activo: record.activo,
    });
    setModalOpen(true);
  };

  const handleGuardar = async (values: Record<string, any>) => {
    setSaving(true);
    try {
      const payload = {
        cedula: values.cedula || null,
        titulo: values.titulo || 'Pbro.',
        apellidos: values.apellidos,
        nombres: values.nombres,
        comunidad: values.comunidad || null,
        telefono: values.telefono || null,
        observaciones: values.observaciones || null,
        esParrocoActual: Boolean(values.esParrocoActual),
        activo: values.activo !== undefined ? Boolean(values.activo) : true,
      };

      if (editing) {
        await parrocosApi.update(editing.id, payload);
        message.success('Sacerdote actualizado correctamente.');
      } else {
        await parrocosApi.create(payload);
        message.success('Sacerdote registrado correctamente.');
      }

      setModalOpen(false);
      cargar();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActivo = async (record: Parroco, checked: boolean) => {
    try {
      await parrocosApi.toggleEstado(record.id, checked);
      message.success(checked ? 'Sacerdote activado.' : 'Sacerdote desactivado.');
      cargar();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    }
  };

  const handleEliminar = async (id: number) => {
    try {
      await parrocosApi.remove(id);
      message.success('Sacerdote eliminado.');
      cargar();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    }
  };

  const columns: ColumnsType<Parroco> = [
    {
      title: 'Sacerdote / Ministro',
      key: 'nombre',
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Space size={6}>
            <Text strong>
              {r.titulo} {r.nombres} {r.apellidos}
            </Text>
            {r.esParrocoActual && (
              <Tag icon={<StarFilled />} color="gold">
                Párroco Actual
              </Tag>
            )}
          </Space>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.cedula ? `CI: ${r.cedula}` : 'Sin cédula'}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Comunidad / Congregación',
      dataIndex: 'comunidad',
      key: 'comunidad',
      render: (val: string | null) => val || '—',
    },
    {
      title: 'Teléfono',
      dataIndex: 'telefono',
      key: 'telefono',
      width: 130,
      render: (val: string | null) => val || '—',
    },
    {
      title: 'Estado',
      dataIndex: 'activo',
      key: 'activo',
      width: 130,
      render: (activo: boolean, r) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Switch
            checked={activo}
            checkedChildren="Activo"
            unCheckedChildren="Inactivo"
            onChange={(checked) => handleToggleActivo(r, checked)}
          />
        </div>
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
            title="¿Eliminar este registro?"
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
            Gestión de Párrocos y Sacerdotes
          </Title>
          <Text type="secondary">
            Administre los sacerdotes, obispos y ministros disponibles en los formularios de sacramentos
          </Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} size="large" onClick={abrirNuevo}>
          Nuevo Sacerdote
        </Button>
      </div>

      <Card>
        <Row gutter={12} style={{ marginBottom: 16 }}>
          <Col xs={24} md={18}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Buscar por nombre, apellido, cédula o comunidad..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onPressEnter={() => cargar(searchText)}
            />
          </Col>
          <Col xs={24} md={6} style={{ textAlign: 'right' }}>
            <Button type="primary" icon={<SearchOutlined />} onClick={() => cargar(searchText)}>
              Buscar
            </Button>
          </Col>
        </Row>

        <Table<Parroco>
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={parrocos}
          scroll={{ x: 700 }}
          rowClassName={() => 'clickable-table-row'}
          onRow={(record) => ({
            onClick: () => setDetailRecord(record),
          })}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Modal
        title={editing ? 'Editar Sacerdote / Ministro' : 'Registrar Sacerdote / Ministro'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        okText={editing ? 'Actualizar' : 'Guardar'}
        cancelText="Cancelar"
        confirmLoading={saving}
        width={640}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleGuardar}>
          <Row gutter={16}>
            <Col xs={24} sm={6}>
              <Form.Item name="titulo" label="Título">
                <Select
                  options={[
                    { value: 'Pbro.', label: 'Pbro.' },
                    { value: 'P.', label: 'P.' },
                    { value: 'Mons.', label: 'Mons.' },
                    { value: 'Diác.', label: 'Diác.' },
                    { value: 'Rvdo.', label: 'Rvdo.' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={9}>
              <Form.Item
                name="apellidos"
                label="Apellidos"
                rules={[{ required: true, message: 'Ingrese los apellidos.' }]}
              >
                <Input placeholder="Ej. IÑAGUAZO MACAS" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={9}>
              <Form.Item
                name="nombres"
                label="Nombres"
                rules={[{ required: true, message: 'Ingrese los nombres.' }]}
              >
                <Input placeholder="Ej. WILLIAM" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="cedula"
                label="Cédula (COD_PAR)"
                rules={[createCedulaFormRule({ checkBackend: false })]}
              >
                <Input placeholder="10 dígitos (opcional)" maxLength={11} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="comunidad" label="Comunidad (COM_PAR)">
                <Input placeholder="Ej. DIOCESANO / MXY" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="telefono" label="Teléfono (TEL_PAR)">
                <Input placeholder="Ej. 2950744" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="observaciones" label="Observaciones (OBS_PAR)">
            <Input.TextArea rows={2} />
          </Form.Item>

          <Row gutter={16}>
            <Col xs={12}>
              <Form.Item
                name="esParrocoActual"
                label="Párroco Actual (firma por defecto)"
                valuePropName="checked"
              >
                <Switch checkedChildren="Sí" unCheckedChildren="No" />
              </Form.Item>
            </Col>
            <Col xs={12}>
              <Form.Item name="activo" label="Estado Activo" valuePropName="checked">
                <Switch checkedChildren="Activo" unCheckedChildren="Inactivo" />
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
        deleteConfirmTitle="¿Eliminar este sacerdote del catálogo?"
        badgeText="SACERDOTE / MINISTRO"
        badgeColor="gold"
        editLabel="Editar Sacerdote"
        title={
          detailRecord
            ? `${detailRecord.titulo} ${detailRecord.nombres} ${detailRecord.apellidos}`
            : ''
        }
        subtitle={
          detailRecord?.comunidad
            ? `Comunidad / Congregación: ${detailRecord.comunidad}`
            : undefined
        }
        tags={
          detailRecord ? (
            <>
              <Tag color={detailRecord.activo ? 'green' : 'default'}>
                {detailRecord.activo ? 'Activo' : 'Inactivo'}
              </Tag>
              {detailRecord.esParrocoActual && (
                <Tag icon={<StarFilled />} color="gold">
                  Párroco Actual
                </Tag>
              )}
            </>
          ) : null
        }
        sections={
          detailRecord
            ? [
                {
                  title: 'Datos del Ministro',
                  icon: <UserOutlined />,
                  fields: [
                    { label: 'Título', value: detailRecord.titulo },
                    { label: 'Cédula / Código', value: detailRecord.cedula },
                    { label: 'Apellidos', value: detailRecord.apellidos },
                    { label: 'Nombres', value: detailRecord.nombres },
                    { label: 'Comunidad / Congregación', value: detailRecord.comunidad },
                    { label: 'Teléfono', value: detailRecord.telefono },
                    { label: 'Observaciones', value: detailRecord.observaciones, span: 24 },
                  ],
                },
              ]
            : []
        }
      />
    </div>
  );
}
