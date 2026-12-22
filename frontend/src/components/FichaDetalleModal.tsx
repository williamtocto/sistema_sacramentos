import React from 'react';
import { Button, Col, Modal, Popconfirm, Row, Space, Tag } from 'antd';
import { DeleteOutlined, EditOutlined, PrinterOutlined } from '@ant-design/icons';

export interface FichaField {
  label: string;
  value: React.ReactNode;
  span?: number; // 12 (media fila) o 24 (fila completa), por defecto 12
}

export interface FichaSection {
  title: string;
  icon?: React.ReactNode;
  fields?: FichaField[];
  customContent?: React.ReactNode;
}

interface FichaDetalleModalProps {
  open: boolean;
  onClose: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onPrint?: () => void;
  printLabel?: string;
  deleteConfirmTitle?: string;
  badgeText: string;
  badgeColor?: string;
  title: string;
  subtitle?: React.ReactNode;
  tags?: React.ReactNode;
  sections: FichaSection[];
  editLabel?: string;
}

/**
 * Vista de ficha moderna reutilizable para Bautizos, Comunión, Confirmación, Personas y Párrocos.
 * Se abre al hacer clic en cualquier fila de la tabla e incluye botón directo para pasar a edición.
 */
export const FichaDetalleModal: React.FC<FichaDetalleModalProps> = ({
  open,
  onClose,
  onEdit,
  onDelete,
  onPrint,
  printLabel = 'Certificado / Imprimir',
  deleteConfirmTitle = '¿Seguro que desea eliminar este registro?',
  badgeText,
  badgeColor = 'gold',
  title,
  subtitle,
  tags,
  sections,
  editLabel = 'Editar Datos',
}) => {
  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={780}
      centered
      className="ficha-modal"
      destroyOnClose
    >
      {/* Cabecera elegante */}
      <div className="ficha-header">
        <div style={{ marginBottom: 8 }}>
          <Tag color={badgeColor} style={{ fontWeight: 600, border: 'none' }}>
            {badgeText}
          </Tag>
        </div>
        <h2
          style={{
            margin: 0,
            color: '#ffffff',
            fontSize: 21,
            fontWeight: 700,
            lineHeight: 1.25,
            paddingRight: 28,
          }}
        >
          {title}
        </h2>
        {subtitle && (
          <div style={{ color: '#cbd5e1', fontSize: 13.5, marginTop: 6 }}>{subtitle}</div>
        )}
        {tags && (
          <div style={{ marginTop: 10 }}>
            <Space size={6} wrap>
              {tags}
            </Space>
          </div>
        )}
      </div>

      {/* Cuerpo organizado en tarjetas limpias */}
      <div className="ficha-body">
        {sections.map((section, idx) => (
          <div className="ficha-section" key={idx}>
            <div className="ficha-section-title">
              {section.icon}
              <span>{section.title}</span>
            </div>

            {section.customContent ? (
              section.customContent
            ) : (
              <Row gutter={[20, 14]}>
                {(section.fields || []).map((field, fIdx) => (
                  <Col xs={24} sm={field.span ?? 12} key={fIdx}>
                    <div className="ficha-field-label">{field.label}</div>
                    <div className="ficha-field-value">
                      {field.value !== null &&
                      field.value !== undefined &&
                      field.value !== ''
                        ? field.value
                        : '—'}
                    </div>
                  </Col>
                ))}
              </Row>
            )}
          </div>
        ))}
      </div>

      {/* Pie de acciones: Eliminar, Cerrar y Editar */}
      <div className="ficha-footer">
        <div>
          {onDelete && (
            <Popconfirm
              title={deleteConfirmTitle}
              onConfirm={onDelete}
              okText="Sí, eliminar"
              cancelText="Cancelar"
              okButtonProps={{ danger: true }}
            >
              <Button danger icon={<DeleteOutlined />}>
                Eliminar
              </Button>
            </Popconfirm>
          )}
        </div>
        <Space wrap>
          <Button onClick={onClose}>Cerrar</Button>
          {onPrint && (
            <Button icon={<PrinterOutlined />} onClick={onPrint}>
              {printLabel}
            </Button>
          )}
          {onEdit && (
            <Button type="primary" icon={<EditOutlined />} onClick={onEdit}>
              {editLabel}
            </Button>
          )}
        </Space>
      </div>
    </Modal>
  );
};
