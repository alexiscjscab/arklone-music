import type { LucideIcon } from 'lucide-react';
import styled from 'styled-components';

const Page = styled.section`
  min-height: 420px;
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const IconBox = styled.div`
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(139, 92, 246, 0.18);
  border-radius: 13px;
  color: #ad98f6;
  background: rgba(139, 92, 246, 0.08);
`;

const Title = styled.h1`
  margin: 0;
  font-size: clamp(1.7rem, 4vw, 2.5rem);
  letter-spacing: -0.035em;
`;

const EmptyState = styled.div`
  min-height: 280px;
  display: grid;
  place-items: center;
  border: 1px dashed rgba(177, 181, 216, 0.12);
  border-radius: 18px;
  color: #85899a;
  background: rgba(18, 20, 32, 0.38);
  text-align: center;
`;

interface SectionPageProps {
  title: string;
  description: string;
  icon: LucideIcon;
}

export function SectionPage({ title, description, icon: Icon }: SectionPageProps) {
  return (
    <Page>
      <Header>
        <IconBox><Icon size={21} /></IconBox>
        <Title>{title}</Title>
      </Header>
      <EmptyState>
        <div>
          <p>{description}</p>
        </div>
      </EmptyState>
    </Page>
  );
}
