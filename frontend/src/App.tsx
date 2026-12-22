import React, { useState } from 'react';
import { Layout, Menu, Tag, Typography } from 'antd';
import type { MenuProps } from 'antd';
import {
  BookOutlined,
  CheckCircleOutlined,
  DashboardOutlined,
  FileProtectOutlined,
  FileTextOutlined,
  FireOutlined,
  HeartOutlined,
  SettingOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import DashboardPage from './pages/DashboardPage';
import BautizosPage from './pages/BautizosPage';
import ComunionesPage from './pages/ComunionesPage';
import ConfirmacionesPage from './pages/ConfirmacionesPage';
import MatrimoniosPage from './pages/MatrimoniosPage';
import DefuncionesPage from './pages/DefuncionesPage';
import DocumentosPage from './pages/DocumentosPage';
import PersonasPage from './pages/PersonasPage';
import ParrocosPage from './pages/ParrocosPage';
import ConfiguracionPage from './pages/ConfiguracionPage';

const { Header, Sider, Content, Footer } = Layout;
const { Text } = Typography;

export default function App() {
  const [seccion, setSeccion] = useState<string>('dashboard');
  const [collapsed, setCollapsed] = useState(false);

  const menuItems: MenuProps['items'] = [
    {
      key: 'dashboard',
      icon: <DashboardOutlined />,
      label: 'Panel Principal',
    },
    {
      type: 'group',
      label: collapsed ? '' : 'Sacramentos',
      children: [
        { key: 'bautizos', icon: <BookOutlined />, label: 'Bautizos' },
        { key: 'comuniones', icon: <CheckCircleOutlined />, label: 'Primera Comunión' },
        { key: 'confirmaciones', icon: <FireOutlined />, label: 'Confirmación' },
        { key: 'matrimonio', icon: <HeartOutlined />, label: 'Matrimonio' },
        { key: 'defuncion', icon: <FileProtectOutlined />, label: 'Defunción' },
      ],
    },
    {
      type: 'group',
      label: collapsed ? '' : 'Documentos y Trámites',
      children: [
        { key: 'documentos', icon: <FileTextOutlined />, label: 'Documentos / Certificados' },
      ],
    },
    {
      type: 'group',
      label: collapsed ? '' : 'Registro Central',
      children: [
        { key: 'personas', icon: <TeamOutlined />, label: 'Personas' },
      ],
    },
    {
      type: 'group',
      label: collapsed ? '' : 'Utilitarios y Configuración',
      children: [
        { key: 'parrocos', icon: <UserOutlined />, label: 'Párrocos / Sacerdotes' },
        { key: 'configuracion', icon: <SettingOutlined />, label: 'Aranceles y Parroquia' },
      ],
    },
  ];

  const renderContent = () => {
    switch (seccion) {
      case 'dashboard':
        return <DashboardPage onNavigate={setSeccion} />;
      case 'bautizos':
        return <BautizosPage />;
      case 'comuniones':
        return <ComunionesPage />;
      case 'confirmaciones':
        return <ConfirmacionesPage />;
      case 'matrimonio':
        return <MatrimoniosPage />;
      case 'defuncion':
        return <DefuncionesPage />;
      case 'documentos':
        return <DocumentosPage />;
      case 'personas':
        return <PersonasPage />;
      case 'parrocos':
        return <ParrocosPage />;
      case 'configuracion':
        return <ConfiguracionPage />;
      default:
        return <DashboardPage onNavigate={setSeccion} />;
    }
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={260}
        breakpoint="lg"
        style={{ background: '#0f172a' }}
      >
        <div className="parish-sider-brand">
          <h1>{collapsed ? 'SPS' : 'San Pedro de Sayausí'}</h1>
          {!collapsed && <p>Arquidiócesis de Cuenca</p>}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[seccion]}
          items={menuItems}
          onClick={(e) => setSeccion(e.key)}
          style={{ background: '#0f172a', borderRight: 0 }}
        />
      </Sider>

      <Layout>
        <Header
          style={{
            background: '#ffffff',
            padding: '0 24px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Text strong style={{ fontSize: 15, color: '#1e3a5f' }}>
            Sistema Automatizado de los Sacramentos
          </Text>
          <Tag color="processing">Sayausí — Cuenca, Ecuador</Tag>
        </Header>

        <Content style={{ padding: 24, maxWidth: 1400, width: '100%', margin: '0 auto' }}>
          {renderContent()}
        </Content>

        <Footer style={{ textAlign: 'center', color: '#64748b', fontSize: 13 }}>
          Parroquia Eclesiástica San Pedro de Sayausí · Arquidiócesis de Cuenca · Sistema de Sacramentos
        </Footer>
      </Layout>
    </Layout>
  );
}
