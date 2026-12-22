import React, { useEffect, useState } from 'react';
import {
  Button,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Tooltip,
  message,
} from 'antd';
import { PlusOutlined, UserOutlined } from '@ant-design/icons';
import { getApiErrorMessage, personasApi } from '../api/client';
import type { PersonaResumen } from '../types/sacramentos';
import { createCedulaFormRule } from '../utils/cedula';

interface PersonaPickerProps {
  value?: number | null;
  onChange?: (value: number | null) => void;
  placeholder?: string;
  initialPersona?: PersonaResumen | null;
  disabled?: boolean;
}

/**
 * Selector normalizado de Persona (para Padre, Madre, Padrinos o Madrinas).
 * Permite buscar personas existentes por cédula/nombre o crear una nueva inline sin duplicados.
 */
export const PersonaPicker: React.FC<PersonaPickerProps> = ({
  value,
  onChange,
  placeholder = 'Buscar por cédula, apellidos o nombres...',
  initialPersona,
  disabled = false,
}) => {
  const [options, setOptions] = useState<PersonaResumen[]>([]);
  const [searching, setSearching] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [quickForm] = Form.useForm();

  useEffect(() => {
    if (initialPersona) {
      setOptions((prev) =>
        prev.some((p) => p.id === initialPersona.id) ? prev : [initialPersona, ...prev],
      );
    }
  }, [initialPersona]);

  const buscar = async (texto: string) => {
    setSearching(true);
    try {
      const data = await personasApi.list(texto, 25);
      setOptions((prev) => {
        const merged: PersonaResumen[] = [...data];
        if (initialPersona && !merged.some((p) => p.id === initialPersona.id)) {
          merged.unshift(initialPersona);
        }
        // Mantener el elemento actualmente seleccionado si ya estaba en prev
        if (value && !merged.some((p) => p.id === value)) {
          const current = prev.find((p) => p.id === value);
          if (current) merged.unshift(current);
        }
        return merged;
      });
    } catch {
      // Silencioso en búsqueda
    } finally {
      setSearching(false);
    }
  };

  const handleCrearPersona = async (values: {
    cedula?: string;
    apellidos: string;
    nombres: string;
    telefono?: string;
  }) => {
    setCreating(true);
    try {
      const creada = await personasApi.create(values);
      setOptions((prev) => [creada, ...prev.filter((p) => p.id !== creada.id)]);
      onChange?.(creada.id);
      message.success(`Persona registrada: ${creada.apellidos} ${creada.nombres}`);
      quickForm.resetFields();
      setModalOpen(false);
    } catch (err) {
      message.error(getApiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <Space.Compact style={{ width: '100%' }}>
        <Select<number>
          showSearch
          allowClear
          disabled={disabled}
          value={value ?? undefined}
          placeholder={placeholder}
          filterOption={false}
          loading={searching}
          onFocus={() => {
            if (options.length <= 1) buscar('');
          }}
          onSearch={buscar}
          onChange={(val) => onChange?.(val ?? null)}
          notFoundContent={
            searching
              ? 'Buscando...'
              : 'Sin resultados. Use el botón + para registrar una nueva persona.'
          }
          style={{ width: '100%' }}
          options={options.map((p) => ({
            value: p.id,
            label: `${p.apellidos} ${p.nombres}${p.cedula ? ` · CI: ${p.cedula}` : ' · (Sin cédula)'}`,
          }))}
        />
        <Tooltip title="Registrar nueva persona">
          <Button
            icon={<PlusOutlined />}
            disabled={disabled}
            onClick={() => setModalOpen(true)}
          />
        </Tooltip>
      </Space.Compact>

      <Modal
        title={
          <Space>
            <UserOutlined />
            <span>Registrar Nueva Persona</span>
          </Space>
        }
        open={modalOpen}
        onCancel={() => {
          quickForm.resetFields();
          setModalOpen(false);
        }}
        onOk={() => quickForm.submit()}
        okText="Guardar y Seleccionar"
        cancelText="Cancelar"
        confirmLoading={creating}
        destroyOnClose
      >
        <Form form={quickForm} layout="vertical" onFinish={handleCrearPersona}>
          <Form.Item
            name="cedula"
            label="Cédula Ecuatoriana (opcional en registros históricos)"
            validateTrigger="onBlur"
            rules={[createCedulaFormRule({ checkBackend: true })]}
          >
            <Input
              placeholder="Ej. 0104567890"
              maxLength={11}
              autoComplete="off"
            />
          </Form.Item>
          <Form.Item
            name="apellidos"
            label="Apellidos"
            rules={[{ required: true, message: 'Ingrese los apellidos.' }]}
          >
            <Input placeholder="Ej. GUICHAY QUITO" />
          </Form.Item>
          <Form.Item
            name="nombres"
            label="Nombres"
            rules={[{ required: true, message: 'Ingrese los nombres.' }]}
          >
            <Input placeholder="Ej. CARLOS FABIAN" />
          </Form.Item>
          <Form.Item name="telefono" label="Teléfono (opcional)">
            <Input placeholder="Ej. 0991234567" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};
