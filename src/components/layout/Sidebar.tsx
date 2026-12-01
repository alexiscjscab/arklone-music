import {
  Heart,
  House,
  Library,
  ListMusic,
  Music2,
  Settings,
  SlidersHorizontal,
  Wifi,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import styled from 'styled-components';

const navigation = [
  { label: 'Inicio', to: '/', icon: House },
  { label: 'Mi biblioteca', to: '/library', icon: Library },
  { label: 'Playlists', to: '/playlists', icon: ListMusic },
  { label: 'Música local', to: '/local', icon: Music2 },
  { label: 'Spotify', to: '/spotify', icon: Wifi },
  { label: 'Configuración', to: '/settings', icon: Settings },
] as const;

const Aside = styled.aside`
  position: fixed;
  z-index: 20;
  inset: 0 auto 0 0;
  width: 232px;
  display: flex;
  flex-direction: column;
  border-right: 1px solid rgba(177, 181, 216, 0.1);
  background: rgba(10, 11, 19, 0.92);
  backdrop-filter: blur(18px);

  @media (max-width: 860px) {
    width: 76px;
  }

  @media (max-width: 600px) {
    inset: auto 0 0;
    width: 100%;
    height: 68px;
    border-top: 1px solid rgba(177, 181, 216, 0.1);
    border-right: 0;
  }
`;

const Brand = styled(NavLink)`
  height: 88px;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 0 24px;
  color: #f7f7fb;
  text-decoration: none;
  font-size: 0.92rem;
  font-weight: 800;
  letter-spacing: 0.09em;

  @media (max-width: 860px) {
    height: 76px;
    justify-content: center;
    padding: 0;
  }

  @media (max-width: 600px) {
    display: none;
  }
`;

const BrandMark = styled.span`
  width: 34px;
  height: 34px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid rgba(139, 92, 246, 0.42);
  border-radius: 10px;
  color: #a98aff;
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.19), rgba(50, 200, 220, 0.07));
  box-shadow: 0 0 24px rgba(139, 92, 246, 0.12);
`;

const BrandName = styled.span`
  @media (max-width: 860px) {
    display: none;
  }
`;

const Nav = styled.nav`
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 14px;

  @media (max-width: 860px) {
    align-items: center;
    padding: 8px 10px;
  }

  @media (max-width: 600px) {
    height: 100%;
    flex-direction: row;
    justify-content: space-around;
    gap: 2px;
    padding: 5px 6px;
  }
`;

const NavItem = styled(NavLink)`
  height: 46px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: 12px;
  color: #9296a8;
  text-decoration: none;
  font-size: 0.88rem;
  transition: 160ms ease;

  &:hover {
    color: #dfe1ec;
    background: rgba(255, 255, 255, 0.025);
  }

  &.active {
    border-color: rgba(139, 92, 246, 0.16);
    color: #c4b3ff;
    background: linear-gradient(90deg, rgba(139, 92, 246, 0.15), rgba(139, 92, 246, 0.04));
  }

  @media (max-width: 860px) {
    width: 46px;
    justify-content: center;
    padding: 0;
  }

  @media (max-width: 600px) {
    width: 48px;
    height: 56px;
  }
`;

const Label = styled.span`
  @media (max-width: 860px) {
    display: none;
  }
`;

const Footer = styled.div`
  margin-top: auto;
  padding: 18px;

  @media (max-width: 860px), (max-width: 600px) {
    display: none;
  }
`;

export function Sidebar() {
  return (
    <Aside aria-label="Navegación principal">
      <Brand to="/" aria-label="ARKLONE MUSIC, inicio">
        <BrandMark><SlidersHorizontal size={17} /></BrandMark>
        <BrandName>ARKLONE</BrandName>
      </Brand>
      <Nav>
        {navigation.map(({ label, to, icon: Icon }) => (
          <NavItem key={to} to={to} end={to === '/'} title={label} aria-label={label}>
            <Icon size={18} strokeWidth={1.8} />
            <Label>{label}</Label>
          </NavItem>
        ))}
      </Nav>
      <Footer>
        <Heart size={16} aria-hidden="true" />
      </Footer>
    </Aside>
  );
}
