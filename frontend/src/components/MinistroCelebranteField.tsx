import React, { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Col,
  Form,
  Input,
  Modal,
  Row,
  Segmented,
  Select,
  Space,
  Tag,
  Tooltip,
  message,
} from 'antd';
import type { FormInstance } from 'antd';
import { PlusOutlined, UserAddOutlined } from '@ant-design/icons';
import { getApiErrorMessage, parrocosApi } from '../api/client';
import type { Parroco } from '../types/sacramentos';
import { createCedulaFormRule } from '../utils/cedula';

type ModoMinistro = 'catalogo' | 'externo';

export function formatParrocoNombre(p: Parroco): string {
  return `${p.titulo} ${p.nombres} ${p.apellidos}`.replace(/\s+/g, ' ').trim();
}

export function buildParrocoOptions(parrocos: Parroco[], extras: Array<Parroco | null | undefined> = []) {
  const map = new Map<number, Parroco>();
  for (const p of parrocos) {
    map.set(p.id, p);
  }
  for (const extra of extras) {
    if (extra && !map.has(extra.id)) {
      map.set(extra.id, extra);
    }
  }
  return Array.from(map.values()).map((p) => ({
    value: p.id,
    label: `${formatParrocoNombre(p)}${p.activo ? '' : ' (Inactivo)'}`,
  }));
}

/**
 * Renderiza el Sacerdote Celebrante en la ficha de detalle de forma consistente
 * con el formulario de edición (indicando si es histórico/externo).
 */
export function renderMinistroDetalle(
  ministro?: Parroco | null,
  textoExterno?: string | null,
): React.ReactNode {
  if (ministro) {
    return formatParrocoNombre(ministro);
  }
  if (textoExterno?.trim()) {
    return (
      <Space size={6} wrap>
        <span>{textoExterno}</span>
        <Tag color="default" style={{ margin: 0, fontSize: 11 }}>
          Externo / Histórico
        </Tag>
      </Space>
    );
  }
  return null;
}

/**
 * Intenta separar un nombre en texto libre (ej. "PBRO. JOSE MARIA GUZMAN ROCHE")
 * para prellenar el modal de alta rápida en el catálogo de sacerdotes.
 */
function parseNombreSacerdote(raw: string): {
  titulo: string;
  nombres: string;
  apellidos: string;
} {
  let texto = raw.trim().replace(/\s+/g, ' ');
  let titulo = 'Pbro.';

  const prefijos: Array<{ regex: RegExp; titulo: string }> = [
    { regex: /^(MONSEÑOR|MONSENOR|MONS\.?)\s+/i, titulo: 'Mons.' },
    { regex: /^(PBRO\.?|PRESB[IÍ]TERO)\s+/i, titulo: 'Pbro.' },
    { regex: /^(PADRE|P\.)\s+/i, titulo: 'P.' },
    { regex: /^(DI[AÁ]C\.?|DI[AÁ]CONO)\s+/i, titulo: 'Diác.' },
    { regex: /^(RVDO\.?|REVERENDO)\s+/i, titulo: 'Rvdo.' },
  ];

  for (const pref of prefijos) {
    if (pref.regex.test(texto)) {
      titulo = pref.titulo;
      texto = texto.replace(pref.regex, '').trim();
      break;
    }
  }

  const palabras = texto.split(' ').filter(Boolean);
  if (palabras.length === 0) {
    return { titulo, nombres: '', apellidos: '' };
  }
  if (palabras.length === 1) {
    return { titulo, nombres: palabras[0], apellidos: '' };
  }
  if (palabras.length === 2) {
    return { titulo, nombres: palabras[0], apellidos: palabras[1] };
  }
  // En nombres de sacerdotes suele venir: NOMBRES + APELLIDOS (ej. JOSE MARIA GUZMAN ROCHE)
  const corte = palabras.length >= 4 ? palabras.length - 2 : 1;
  return {
    titulo,
    nombres: palabras.slice(0, corte).join(' '),
    apellidos: palabras.slice(corte).join(' '),
  };
}

interface MinistroCelebranteFieldProps {
  form: FormInstance;
  parrocos: Parroco[];
  onParrocoCreated?: (nuevo: Parroco) => void;
  initialMinistro?: Parroco | null;
  textFieldName?: 'ministroExterno' | 'obispoMinistro';
  label?: string;
  selectPlaceholder?: string;
  textPlaceholder?: string;
  defaultEmptyMode?: ModoMinistro;
}

/**
 * Campo unificado de Sacerdote / Ministro Celebrante.
 * Evita mostrar dos cajas contradictorias (una vacía y otra llena):
 * siempre muestra un único campo "Sacerdote Celebrante" que se sincroniza
 * automáticamente con catálogo (ministroId) o externo/histórico (ministroExterno/obispoMinistro),
 * y permite registrar un sacerdote histórico en el catálogo con un clic.
 */
export const MinistroCelebranteField: React.FC<MinistroCelebranteFieldProps> = ({
  form,
  parrocos,
  onParrocoCreated,
  initialMinistro,
  textFieldName = 'ministroExterno',
  label = 'Sacerdote Celebrante',
  selectPlaceholder = 'Seleccione sacerdote del catálogo',
  textPlaceholder = 'Ej. PBRO. JOSÉ MARÍA GUZMÁN ROCHE',
  defaultEmptyMode = 'catalogo',
}) => {
  const ministroId = Form.useWatch('ministroId', form) as number | null | undefined;
  const textoExterno = Form.useWatch(textFieldName, form) as string | null | undefined;

  const [modo, setModo] = useState<ModoMinistro>(defaultEmptyMode);
  const [modalOpen, setModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [quickForm] = Form.useForm();

  // Sincroniza el modo automáticamente cuando se carga un registro para editar o se resetea el form
  useEffect(() => {
    if (ministroId) {
      setModo('catalogo');
    } else if (textoExterno && textoExterno.trim().length > 0) {
      setModo('externo');
    }
  }, [ministroId, textoExterno]);

  const options = useMemo(
    () => buildParrocoOptions(parrocos, [initialMinistro]),
    [parrocos, initialMinistro],
  );

  const handleCambiarModo = (nuevoModo: ModoMinistro) => {
    setModo(nuevoModo);
    if (nuevoModo === 'catalogo') {
      form.setFieldValue(textFieldName, null);
    } else {
      form.setFieldValue('ministroId', null);
    }
  };

  const abrirModalAltaRapida = () => {
    quickForm.resetFields();
    if (modo === 'externo' && textoExterno?.trim()) {
      const parsed = parseNombreSacerdote(textoExterno);
      quickForm.setFieldsValue({
        titulo: parsed.titulo,
        nombres: parsed.nombres,
        apellidos: parsed.apellidos,
        comunidad: 'DIOCESANO',
      });
    } else {
      quickForm.setFieldsValue({
        titulo: 'Pbro.',
        comunidad: 'DIOCESANO',
      });
    }
    setModalOpen(true);
  };

  const handleCrearParroco = async (values: {
    titulo: string;
    apellidos: string;
    nombres: string;
    cedula?: string;
    comunidad?: string;
  }) => {
    setCreating(true);
    try {
      const creado = await parrocosApi.create({
        titulo: values.titulo || 'Pbro.',
        apellidos: values.apellidos,
        nombres: values.nombres,
        cedula: values.cedula || null,
        comunidad: values.comunidad || null,
        activo: true,
        esParrocoActual: false,
      });
      onParrocoCreated?.(creado);
      form.setFieldsValue({
        ministroId: creado.id,
        [textFieldName]: null,
      });
      setModo('catalogo');
      message.success(`Sacerdote registrado y vinculado: ${formatParrocoNombre(creado)}`);
      setModalOpen(false);
    } catch (err) {
      message.error(getApiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      {/* Mantiene ambos campos registrados en AntD Form sin duplicar UI */}
      <Form.Item name="ministroId" hidden>
        <Input />
      </Form.Item>
      <Form.Item name={textFieldName} hidden>
        <Input />
      </Form.Item>

      <Form.Item
        className="ministro-field-item"
        label={
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <span>{label}</span>
            <Segmented
              size="small"
              value={modo}
              onChange={(val) => handleCambiarModo(val as ModoMinistro)}
              options={[
                { label: 'Catálogo', value: 'catalogo' },
                { label: 'Externo / Histórico', value: 'externo' },
              ]}
            />
          </div>
        }
        style={{ marginBottom: 24 }}
      >
        {modo === 'catalogo' ? (
          <Space.Compact style={{ width: '100%' }}>
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder={selectPlaceholder}
              value={ministroId ?? undefined}
              onChange={(val) => {
                form.setFieldsValue({
                  ministroId: val ?? null,
                  [textFieldName]: null,
                });
              }}
              options={options}
              style={{ width: '100%' }}
            />
            <Tooltip title="Registrar nuevo sacerdote en el catálogo">
              <Button icon={<PlusOutlined />} onClick={abrirModalAltaRapida} />
            </Tooltip>
          </Space.Compact>
        ) : (
          <Space.Compact style={{ width: '100%' }}>
            <Input
              allowClear
              placeholder={textPlaceholder}
              value={textoExterno ?? ''}
              onChange={(e) => {
                form.setFieldsValue({
                  ministroId: null,
                  [textFieldName]: e.target.value,
                });
              }}
            />
            <Tooltip title="Guardar este sacerdote en el catálogo y vincularlo">
              <Button icon={<UserAddOutlined />} onClick={abrirModalAltaRapida} />
            </Tooltip>
          </Space.Compact>
        )}
      </Form.Item>

      <Modal
        title="Registrar Sacerdote en el Catálogo"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => quickForm.submit()}
        okText="Guardar y Vincular"
        cancelText="Cancelar"
        confirmLoading={creating}
        width={560}
        destroyOnClose
      >
        <Form form={quickForm} layout="vertical" onFinish={handleCrearParroco}>
          <Row gutter={12}>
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
                name="nombres"
                label="Nombres"
                rules={[{ required: true, message: 'Ingrese los nombres.' }]}
              >
                <Input placeholder="Ej. JOSÉ MARÍA" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={9}>
              <Form.Item
                name="apellidos"
                label="Apellidos"
                rules={[{ required: true, message: 'Ingrese los apellidos.' }]}
              >
                <Input placeholder="Ej. GUZMÁN ROCHE" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="cedula"
                label="Cédula (opcional)"
                rules={[createCedulaFormRule({ checkBackend: false })]}
              >
                <Input placeholder="10 dígitos (opcional)" maxLength={11} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="comunidad" label="Comunidad / Congregación">
                <Input placeholder="Ej. DIOCESANO" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
};
