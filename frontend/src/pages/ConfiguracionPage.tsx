import React, { useEffect, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  BankOutlined,
  DeleteOutlined,
  DollarOutlined,
  EditOutlined,
  PlusOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import { configuracionApi, getApiErrorMessage } from '../api/client';
import type { TipoArancel, TipoTramite } from '../types/sacramentos';

const { Title, Text } = Typography;

const CATEGORIA_LABELS: Record<TipoTramite, { label: string; color: string }> = {
  BAUTIZO: { label: 'Bautizo', color: 'blue' },
  COMUNION: { label: 'Primera Comunión', color: 'green' },
  CONFIRMACION: { label: 'Confirmación', color: 'purple' },
  MATRIMONIO: { label: 'Matrimonio', color: 'magenta' },
  DEFUNCION: { label: 'Defunción', color: 'default' },
  CERTIFICADO: { label: 'Certificado / Partida', color: 'gold' },
  OTRO: { label: 'Otro', color: 'cyan' },
};

export default function ConfiguracionPage() {
  const [parroquiaForm] = Form.useForm();
  const [arancelForm] = Form.useForm();

  const [aranceles, setAranceles] = useState<TipoArancel[]>([]);
  const [loadingAranceles, setLoadingAranceles] = useState(false);
  const [savingParroquia, setSavingParroquia] = useState(false);
  const [savingArancel, setSavingArancel] = useState(false);

  const [arancelModalOpen, setArancelModalOpen] = useState(false);
  const [editingArancel, setEditingArancel] = useState<TipoArancel | null>(null);

  const cargarTodo = async () => {
    setLoadingAranceles(true);
    try {
      const [conf, lista] = await Promise.all([
        configuracionApi.getParroquia(),
        configuracionApi.listAranceles(),
      ]);
      parroquiaForm.setFieldsValue(conf);
      setAranceles(lista);
    } catch (err) {
      message.error(getApiErrorMessage(err));
    } finally {
      setLoadingAranceles(false);
    }
  };

  useEffect(() => {
    cargarTodo();
  }, []);

  const handleGuardarParroquia = async (values: Record<string, unknown>) => {
    setSavingParroquia(true);
    try {
      await configuracionApi.updateParroquia(values);
      message.success('Parámetros de la parroquia guardados correctamente.');
    } catch (err) {
      message.error(getApiErrorMessage(err));
    } finally {
      setSavingParroquia(false);
    }
  };

  const abrirNuevoArancel = () => {
    setEditingArancel(null);
    arancelForm.resetFields();
    arancelForm.setFieldsValue({ categoria: 'BAUTIZO', valor: 10, activo: true });
    setArancelModalOpen(true);
  };

  const abrirEditarArancel = (record: TipoArancel) => {
    setEditingArancel(record);
    arancelForm.setFieldsValue({
      codigo: record.codigo,
      nombre: record.nombre,
      categoria: record.categoria,
      valor: Number(record.valor),
      descripcion: record.descripcion,
      activo: record.activo,
    });
    setArancelModalOpen(true);
  };

  const handleGuardarArancel = async (values: Record<string, unknown>) => {
    setSavingArancel(true);
    try {
      if (editingArancel) {
        await configuracionApi.updateArancel(editingArancel.id, values);
        message.success('Arancel actualizado.');
      } else {
        await configuracionApi.createArancel(values);
        message.success('Arancel creado.');
      }
      setArancelModalOpen(false);
      cargarTodo();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    } finally {
      setSavingArancel(false);
    }
  };

  const handleEliminarArancel = async (id: number) => {
    try {
      await configuracionApi.removeArancel(id);
      message.success('Arancel eliminado.');
      cargarTodo();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    }
  };

  const columnsAranceles: ColumnsType<TipoArancel> = [
    {
      title: 'Código',
      dataIndex: 'codigo',
      key: 'codigo',
      width: 120,
      render: (val: string) => <Text code>{val}</Text>,
    },
    {
      title: 'Servicio / Sacramento',
      dataIndex: 'nombre',
      key: 'nombre',
      render: (val: string, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>{val}</Text>
          {r.descripcion && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {r.descripcion}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Categoría',
      dataIndex: 'categoria',
      key: 'categoria',
      width: 165,
      render: (cat: TipoTramite) => (
        <Tag color={CATEGORIA_LABELS[cat]?.color}>{CATEGORIA_LABELS[cat]?.label || cat}</Tag>
      ),
    },
    {
      title: 'Costo (USD)',
      dataIndex: 'valor',
      key: 'valor',
      width: 120,
      render: (val: string | number) => (
        <Text strong style={{ color: '#0f766e' }}>
          ${Number(val).toFixed(2)}
        </Text>
      ),
    },
    {
      title: 'Estado',
      dataIndex: 'activo',
      key: 'activo',
      width: 100,
      render: (activo: boolean) => (
        <Tag color={activo ? 'green' : 'default'}>{activo ? 'Activo' : 'Inactivo'}</Tag>
      ),
    },
    {
      title: 'Acciones',
      key: 'acciones',
      width: 100,
      render: (_, r) => (
        <Space size="small">
          <Button size="small" icon={<EditOutlined />} onClick={() => abrirEditarArancel(r)} />
          <Popconfirm
            title="¿Eliminar este arancel?"
            onConfirm={() => handleEliminarArancel(r.id)}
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
            Configuración General y Aranceles
          </Title>
          <Text type="secondary">
            Configure costos de trámites sacramentales y datos institucionales para certificados
          </Text>
        </div>
      </div>

      <Card>
        <Tabs
          defaultActiveKey="aranceles"
          items={[
            {
              key: 'aranceles',
              label: (
                <span>
                  <DollarOutlined /> Aranceles y Costos
                </span>
              ),
              children: (
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 16,
                    }}
                  >
                    <Text type="secondary">
                      Los valores configurados aquí se cargan automáticamente en los formularios de sacramentos (con opción de pago o exoneración).
                    </Text>
                    <Button type="primary" icon={<PlusOutlined />} onClick={abrirNuevoArancel}>
                      Nuevo Arancel
                    </Button>
                  </div>

                  <Table<TipoArancel>
                    rowKey="id"
                    loading={loadingAranceles}
                    columns={columnsAranceles}
                    dataSource={aranceles}
                    pagination={false}
                    scroll={{ x: 750 }}
                  />
                </div>
              ),
            },
            {
              key: 'parroquia',
              label: (
                <span>
                  <BankOutlined /> Datos de la Parroquia
                </span>
              ),
              children: (
                <Form
                  form={parroquiaForm}
                  layout="vertical"
                  onFinish={handleGuardarParroquia}
                  style={{ maxWidth: 820 }}
                >
                  <Row gutter={16}>
                    <Col xs={24} sm={14}>
                      <Form.Item
                        name="nombreParroquia"
                        label="Nombre Oficial de la Parroquia"
                        rules={[{ required: true, message: 'Campo obligatorio.' }]}
                      >
                        <Input />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={10}>
                      <Form.Item
                        name="arquidiocesis"
                        label="Arquidiócesis / Diócesis"
                        rules={[{ required: true, message: 'Campo obligatorio.' }]}
                      >
                        <Input />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={16}>
                    <Col xs={24} sm={8}>
                      <Form.Item name="iglesiaPorDefecto" label="Iglesia / Templo por Defecto">
                        <Input />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={6}>
                      <Form.Item name="parroquiaCivil" label="Parroquia / Sector">
                        <Input />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={5}>
                      <Form.Item name="ciudad" label="Ciudad">
                        <Input />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={5}>
                      <Form.Item name="pais" label="País">
                        <Input />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={16}>
                    <Col xs={24} sm={12}>
                      <Form.Item name="direccion" label="Dirección">
                        <Input />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12}>
                      <Form.Item name="ruc" label="RUC Parroquial">
                        <Input maxLength={13} />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={16}>
                    <Col xs={24} sm={8}>
                      <Form.Item name="telefono" label="Teléfono Fijo">
                        <Input placeholder="Ej. 4020064" maxLength={30} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={8}>
                      <Form.Item name="movil" label="Teléfono Móvil / Celular">
                        <Input placeholder="Ej. 0991283853" maxLength={30} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={8}>
                      <Form.Item
                        name="correo"
                        label="Correo Electrónico Institucional"
                        rules={[{ type: 'email', message: 'Ingrese un correo válido.' }]}
                      >
                        <Input placeholder="sanpedrosayausi@gmail.com" />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Form.Item name="pieCertificado" label="Texto al Pie de Certificados / Partidas">
                    <Input.TextArea rows={3} />
                  </Form.Item>

                  <Button
                    type="primary"
                    htmlType="submit"
                    icon={<SaveOutlined />}
                    loading={savingParroquia}
                  >
                    Guardar Parámetros de la Parroquia
                  </Button>
                </Form>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={editingArancel ? 'Editar Arancel' : 'Nuevo Arancel / Servicio'}
        open={arancelModalOpen}
        onCancel={() => setArancelModalOpen(false)}
        onOk={() => arancelForm.submit()}
        okText={editingArancel ? 'Actualizar' : 'Guardar'}
        cancelText="Cancelar"
        confirmLoading={savingArancel}
        destroyOnClose
      >
        <Form form={arancelForm} layout="vertical" onFinish={handleGuardarArancel}>
          <Row gutter={16}>
            <Col xs={24} sm={10}>
              <Form.Item
                name="codigo"
                label="Código"
                rules={[{ required: true, message: 'Ingrese un código único.' }]}
              >
                <Input placeholder="Ej. ARA-BAU" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={14}>
              <Form.Item
                name="categoria"
                label="Categoría"
                rules={[{ required: true, message: 'Seleccione una categoría.' }]}
              >
                <Select
                  options={Object.entries(CATEGORIA_LABELS).map(([k, v]) => ({
                    value: k,
                    label: v.label,
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="nombre"
            label="Nombre del Servicio / Arancel"
            rules={[{ required: true, message: 'Ingrese el nombre.' }]}
          >
            <Input placeholder="Ej. Inscripción de Bautizo" />
          </Form.Item>

          <Row gutter={16}>
            <Col xs={12}>
              <Form.Item
                name="valor"
                label="Valor (USD)"
                rules={[{ required: true, message: 'Ingrese el valor.' }]}
              >
                <InputNumber min={0} step={0.5} precision={2} prefix="$" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={12}>
              <Form.Item name="activo" label="Activo" valuePropName="checked">
                <Switch checkedChildren="Sí" unCheckedChildren="No" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="descripcion" label="Descripción">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
