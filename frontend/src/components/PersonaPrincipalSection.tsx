import React, { useState } from 'react';
import {
  Alert,
  Button,
  Col,
  DatePicker,
  Form,
  Input,
  Row,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd';
import {
  CheckCircleOutlined,
  DisconnectOutlined,
  SearchOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import { personasApi } from '../api/client';
import type { Persona } from '../types/sacramentos';
import { createCedulaFormRule } from '../utils/cedula';

const { Text } = Typography;

interface PersonaPrincipalSectionProps {
  selectedPersona: Persona | null;
  onSelectPersona: (persona: Persona | null) => void;
  isEditing?: boolean;
  sacramentoActual: 'BAUTIZO' | 'COMUNION' | 'CONFIRMACION' | 'DEFUNCION';
}

/**
 * Sección unificada para la Persona principal de un sacramento.
 * Permite buscar y reutilizar una Persona ya existente (ej. ya bautizada al registrar su Comunión)
 * o ingresar los datos de una nueva persona con validación estricta de cédula ecuatoriana.
 */
export const PersonaPrincipalSection: React.FC<PersonaPrincipalSectionProps> = ({
  selectedPersona,
  onSelectPersona,
  isEditing = false,
  sacramentoActual,
}) => {
  const [resultados, setResultados] = useState<Persona[]>([]);
  const [buscando, setBuscando] = useState(false);

  const handleBuscar = async (q: string) => {
    setBuscando(true);
    try {
      const data = await personasApi.list(q, 25);
      setResultados(data);
    } catch {
      // Silencioso
    } finally {
      setBuscando(false);
    }
  };

  const handleSeleccionar = async (personaId: number) => {
    const found = resultados.find((p) => p.id === personaId);
    if (found) {
      onSelectPersona(found);
      return;
    }
    try {
      const detalle = await personasApi.get(personaId);
      onSelectPersona(detalle);
    } catch {
      // Silencioso
    }
  };

  const yaTieneEsteSacramento =
    !isEditing &&
    selectedPersona &&
    ((sacramentoActual === 'BAUTIZO' && Boolean(selectedPersona.bautizo)) ||
      (sacramentoActual === 'COMUNION' && Boolean(selectedPersona.comunion)) ||
      (sacramentoActual === 'CONFIRMACION' && Boolean(selectedPersona.confirmacion)) ||
      (sacramentoActual === 'DEFUNCION' && Boolean(selectedPersona.defuncion)));

  return (
    <div
      style={{
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
        borderRadius: 10,
        padding: 16,
        marginBottom: 16,
      }}
    >
      {!isEditing && (
        <div style={{ marginBottom: 14 }}>
          <Space style={{ marginBottom: 6 }}>
            <SearchOutlined style={{ color: '#1e3a5f' }} />
            <Text strong>
              Buscar persona existente (evita duplicar registros)
            </Text>
          </Space>
          <Row gutter={12} align="middle">
            <Col xs={24} md={selectedPersona ? 18 : 24}>
              <Select<number>
                showSearch
                allowClear
                placeholder="Escriba cédula, apellidos o nombres para buscar una persona ya registrada..."
                filterOption={false}
                loading={buscando}
                value={selectedPersona?.id}
                onFocus={() => {
                  if (resultados.length === 0) handleBuscar('');
                }}
                onSearch={handleBuscar}
                onSelect={handleSeleccionar}
                onClear={() => onSelectPersona(null)}
                style={{ width: '100%' }}
                options={resultados.map((p) => ({
                  value: p.id,
                  label: `${p.apellidos} ${p.nombres}${p.cedula ? ` · CI: ${p.cedula}` : ' · Sin cédula'}${
                    p.bautizo ? ' [Bautizado]' : ''
                  }${p.comunion ? ' [Comunión]' : ''}${p.confirmacion ? ' [Confirmado]' : ''}`,
                }))}
              />
            </Col>
            {selectedPersona && (
              <Col xs={24} md={6}>
                <Button
                  block
                  icon={<DisconnectOutlined />}
                  onClick={() => onSelectPersona(null)}
                >
                  Registrar nueva
                </Button>
              </Col>
            )}
          </Row>
        </div>
      )}

      {selectedPersona ? (
        <Alert
          type={yaTieneEsteSacramento ? 'error' : 'info'}
          showIcon
          icon={<CheckCircleOutlined />}
          style={{ marginBottom: 14 }}
          message={
            <Space wrap>
              <span>
                Persona vinculada: <strong>{selectedPersona.apellidos} {selectedPersona.nombres}</strong>
              </span>
              {selectedPersona.bautizo && (
                <Tag color="blue">
                  Bautizo: Lib. {selectedPersona.bautizo.libro} · Fol. {selectedPersona.bautizo.folio} · Acta {selectedPersona.bautizo.numeroActa}
                </Tag>
              )}
              {selectedPersona.comunion && (
                <Tag color="green">
                  Comunión: Lib. {selectedPersona.comunion.libro} · Pág. {selectedPersona.comunion.pagina}
                </Tag>
              )}
              {selectedPersona.confirmacion && (
                <Tag color="purple">
                  Confirmación: Lib. {selectedPersona.confirmacion.libro} · Pág. {selectedPersona.confirmacion.pagina}
                </Tag>
              )}
            </Space>
          }
          description={
            yaTieneEsteSacramento
              ? 'Atención: Esta persona ya tiene registrado este sacramento. No se puede duplicar.'
              : 'Los datos personales y de sus padres se cargaron automáticamente. Si completa o corrige algún campo (como la cédula), se actualizará en el registro único de la persona.'
          }
        />
      ) : (
        <div style={{ marginBottom: 10 }}>
          <Tag icon={<UserAddOutlined />} color="processing">
            Nueva Persona — Se creará en el registro central normalizado
          </Tag>
        </div>
      )}

      <Row gutter={16}>
        <Col xs={24} sm={8}>
          <Form.Item
            name={['persona', 'cedula']}
            label="Cédula Ecuatoriana"
            tooltip="Debe ser única y válida (10 dígitos). Dejar vacío únicamente en registros históricos antiguos sin cédula."
            validateTrigger="onBlur"
            rules={[
              createCedulaFormRule({
                checkBackend: true,
                excludePersonaId: selectedPersona?.id ?? null,
              }),
            ]}
          >
            <Input
              placeholder="Ej. 0104567890 (opcional histórico)"
              maxLength={11}
              autoComplete="off"
            />
          </Form.Item>
        </Col>
        <Col xs={24} sm={8}>
          <Form.Item
            name={['persona', 'apellidos']}
            label="Apellidos"
            rules={[{ required: true, message: 'Ingrese los apellidos.' }]}
          >
            <Input placeholder="Ej. GUICHAY QUITO" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={8}>
          <Form.Item
            name={['persona', 'nombres']}
            label="Nombres"
            rules={[{ required: true, message: 'Ingrese los nombres.' }]}
          >
            <Input placeholder="Ej. CARLOS SANTIAGO" />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col xs={24} sm={8}>
          <Form.Item name={['persona', 'fechaNacimiento']} label="Fecha de Nacimiento">
            <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" placeholder="Seleccione fecha" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={10}>
          <Form.Item name={['persona', 'lugarNacimiento']} label="Lugar de Nacimiento">
            <Input placeholder="Ej. SAYAUSÍ, CUENCA" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={6}>
          <Form.Item name={['persona', 'sexo']} label="Sexo">
            <Select
              allowClear
              placeholder="Seleccione"
              options={[
                { value: 'MASCULINO', label: 'Masculino' },
                { value: 'FEMENINO', label: 'Femenino' },
              ]}
            />
          </Form.Item>
        </Col>
      </Row>
    </div>
  );
};
