import React from 'react';
import {
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Switch,
  Typography,
} from 'antd';
import type { FormInstance } from 'antd';
import { DollarOutlined } from '@ant-design/icons';
import type { EstadoPago, TipoArancel } from '../types/sacramentos';

const { Text } = Typography;

interface PagoFormSectionProps {
  form: FormInstance;
  aranceles: TipoArancel[];
  incluirPago: boolean;
  onToggleIncluirPago: (checked: boolean) => void;
}

export const PagoFormSection: React.FC<PagoFormSectionProps> = ({
  form,
  aranceles,
  incluirPago,
  onToggleIncluirPago,
}) => {
  const estadoPago: EstadoPago | undefined = Form.useWatch(['pago', 'estado'], form);

  const handleSelectArancel = (arancelId?: number) => {
    const encontrado = aranceles.find((a) => a.id === arancelId);
    if (encontrado && estadoPago !== 'EXONERADO') {
      form.setFieldValue(['pago', 'monto'], Number(encontrado.valor));
    }
  };

  const handleEstadoChange = (estado: EstadoPago) => {
    if (estado === 'EXONERADO') {
      form.setFieldValue(['pago', 'monto'], 0);
    } else {
      const arancelId = form.getFieldValue(['pago', 'tipoArancelId']);
      const encontrado = aranceles.find((a) => a.id === arancelId);
      if (encontrado) {
        form.setFieldValue(['pago', 'monto'], Number(encontrado.valor));
      }
    }
  };

  return (
    <div
      style={{
        background: '#fafaf9',
        border: '1px solid #e7e5e4',
        borderRadius: 10,
        padding: 16,
        marginBottom: 16,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: incluirPago ? 14 : 0,
        }}
      >
        <Text strong>
          <DollarOutlined style={{ color: '#b45309', marginRight: 6 }} />
          Arancel / Pago del Trámite
        </Text>
        <Switch
          checked={incluirPago}
          onChange={onToggleIncluirPago}
          checkedChildren="Registrar pago"
          unCheckedChildren="Sin pago"
        />
      </div>

      {incluirPago && (
        <>
          <Row gutter={16}>
            <Col xs={24} sm={10}>
              <Form.Item name={['pago', 'tipoArancelId']} label="Concepto / Arancel">
                <Select
                  allowClear
                  placeholder="Seleccione arancel"
                  onChange={handleSelectArancel}
                  options={aranceles.map((a) => ({
                    value: a.id,
                    label: `${a.nombre} ($${Number(a.valor).toFixed(2)})`,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={7}>
              <Form.Item
                name={['pago', 'estado']}
                label="Estado"
                rules={[{ required: true, message: 'Seleccione el estado.' }]}
              >
                <Select
                  onChange={handleEstadoChange}
                  options={[
                    { value: 'PAGADO', label: 'Pagado' },
                    { value: 'EXONERADO', label: 'Exonerado' },
                    { value: 'PENDIENTE', label: 'Pendiente' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={7}>
              <Form.Item
                name={['pago', 'monto']}
                label="Monto (USD)"
                rules={[{ required: true, message: 'Ingrese el monto.' }]}
              >
                <InputNumber
                  min={0}
                  step={0.5}
                  precision={2}
                  prefix="$"
                  disabled={estadoPago === 'EXONERADO'}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
          </Row>

          {estadoPago === 'EXONERADO' ? (
            <Form.Item
              name={['pago', 'motivoExoneracion']}
              label="Motivo de Exoneración"
              rules={[{ required: true, message: 'Indique el motivo de exoneración.' }]}
            >
              <Input placeholder="Ej. Autorizado por el Sr. Párroco por situación socioeconómica" />
            </Form.Item>
          ) : (
            <Row gutter={16}>
              <Col xs={24} sm={8}>
                <Form.Item name={['pago', 'metodoPago']} label="Método de Pago">
                  <Select
                    options={[
                      { value: 'EFECTIVO', label: 'Efectivo' },
                      { value: 'TRANSFERENCIA', label: 'Transferencia Bancaria' },
                      { value: 'TARJETA', label: 'Tarjeta' },
                      { value: 'OTRO', label: 'Otro' },
                    ]}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} sm={8}>
                <Form.Item name={['pago', 'numeroRecibo']} label="N.º de Recibo / Comprobante">
                  <Input placeholder="Ej. REC-2026-001" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={8}>
                <Form.Item name={['pago', 'fechaPago']} label="Fecha de Pago">
                  <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
                </Form.Item>
              </Col>
            </Row>
          )}
        </>
      )}
    </div>
  );
};
