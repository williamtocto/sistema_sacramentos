import React, { useEffect, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Row,
  Space,
  Spin,
  Statistic,
  Tag,
  Typography,
} from 'antd';
import {
  BankOutlined,
  BookOutlined,
  CheckCircleOutlined,
  DollarOutlined,
  FileProtectOutlined,
  FireOutlined,
  HeartOutlined,
  SettingOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { configuracionApi } from '../api/client';
import type { DashboardResumen } from '../types/sacramentos';

const { Title, Text } = Typography;

interface DashboardPageProps {
  onNavigate: (section: string) => void;
}

export default function DashboardPage({ onNavigate }: DashboardPageProps) {
  const [resumen, setResumen] = useState<DashboardResumen | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    configuracionApi
      .resumen()
      .then(setResumen)
      .catch(() => setResumen(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 64 }}>
        <Spin size="large" />
      </div>
    );
  }

  const parroquia = resumen?.configuracion;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Card
        style={{
          background: 'linear-gradient(135deg, #1e3a5f 0%, #2b547e 100%)',
          border: 'none',
          color: '#fff',
        }}
      >
        <Row gutter={[16, 16]} align="middle" justify="space-between">
          <Col xs={24} lg={16}>
            <Tag color="gold" style={{ marginBottom: 8 }}>
              {parroquia?.arquidiocesis || 'Arquidiócesis de Cuenca'}
            </Tag>
            <Title level={2} style={{ color: '#fff', margin: '0 0 6px' }}>
              {parroquia?.nombreParroquia || 'Parroquia Eclesiástica San Pedro de Sayausí'}
            </Title>
            <Text style={{ color: '#e2e8f0', fontSize: 15 }}>
              Sistema Automatizado de los Sacramentos —{' '}
              {parroquia
                ? `${parroquia.parroquiaCivil}, ${parroquia.ciudad}, ${parroquia.pais}`
                : 'Sayausí, Cuenca, Ecuador'}
            </Text>
          </Col>
          <Col xs={24} lg={8} style={{ textAlign: 'right' }}>
            <Space wrap>
              <Button type="primary" ghost onClick={() => onNavigate('bautizos')}>
                + Registrar Bautizo
              </Button>
              <Button ghost onClick={() => onNavigate('matrimonio')}>
                + Registrar Matrimonio
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={8} xl={4}>
          <Card hoverable onClick={() => onNavigate('bautizos')}>
            <Statistic
              title="Bautizos"
              value={resumen?.totalBautizos ?? 0}
              prefix={<BookOutlined style={{ color: '#2563eb' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8} xl={4}>
          <Card hoverable onClick={() => onNavigate('comuniones')}>
            <Statistic
              title="Comuniones"
              value={resumen?.totalComuniones ?? 0}
              prefix={<CheckCircleOutlined style={{ color: '#16a34a' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8} xl={4}>
          <Card hoverable onClick={() => onNavigate('confirmaciones')}>
            <Statistic
              title="Confirmaciones"
              value={resumen?.totalConfirmaciones ?? 0}
              prefix={<FireOutlined style={{ color: '#9333ea' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8} xl={4}>
          <Card hoverable onClick={() => onNavigate('matrimonio')}>
            <Statistic
              title="Matrimonios"
              value={resumen?.totalMatrimonios ?? 0}
              prefix={<HeartOutlined style={{ color: '#db2777' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8} xl={4}>
          <Card hoverable onClick={() => onNavigate('defuncion')}>
            <Statistic
              title="Defunciones"
              value={resumen?.totalDefunciones ?? 0}
              prefix={<FileProtectOutlined style={{ color: '#475569' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8} xl={4}>
          <Card hoverable onClick={() => onNavigate('personas')}>
            <Statistic
              title="Personas"
              value={resumen?.totalPersonas ?? 0}
              prefix={<TeamOutlined style={{ color: '#0f766e' }} />}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card hoverable onClick={() => onNavigate('parrocos')}>
            <Statistic
              title="Párrocos / Sacerdotes Activos"
              value={resumen?.parrocosActivos ?? 0}
              prefix={<UserOutlined style={{ color: '#1e3a5f' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card hoverable onClick={() => onNavigate('configuracion')}>
            <Statistic
              title="Recaudación en Aranceles"
              value={resumen?.totalRecaudado ?? 0}
              precision={2}
              prefix={<DollarOutlined style={{ color: '#b45309' }} />}
              suffix="USD"
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card hoverable onClick={() => onNavigate('configuracion')}>
            <Statistic
              title="Trámites Pagados / Exonerados"
              value={`${resumen?.tramitesPagados ?? 0} / ${resumen?.tramitesExonerados ?? 0}`}
              prefix={<BankOutlined style={{ color: '#475569' }} />}
            />
          </Card>
        </Col>
      </Row>

      <Card title="Accesos Rápidos">
        <Row gutter={[12, 12]}>
          <Col xs={24} sm={12} md={8}>
            <Button
              block
              size="large"
              icon={<BookOutlined />}
              onClick={() => onNavigate('bautizos')}
            >
              Libro de Bautizos
            </Button>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Button
              block
              size="large"
              icon={<CheckCircleOutlined />}
              onClick={() => onNavigate('comuniones')}
            >
              Libro de Primera Comunión
            </Button>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Button
              block
              size="large"
              icon={<FireOutlined />}
              onClick={() => onNavigate('confirmaciones')}
            >
              Libro de Confirmaciones
            </Button>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Button
              block
              size="large"
              icon={<HeartOutlined />}
              onClick={() => onNavigate('matrimonio')}
            >
              Matrimonio (Actas, Notas y Avisos)
            </Button>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Button
              block
              size="large"
              icon={<FileProtectOutlined />}
              onClick={() => onNavigate('defuncion')}
            >
              Libro de Defunciones
            </Button>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Button
              block
              size="large"
              icon={<SettingOutlined />}
              onClick={() => onNavigate('configuracion')}
            >
              Aranceles y Parroquia
            </Button>
          </Col>
        </Row>
      </Card>
    </div>
  );
}
