import type { LucideIcon } from 'lucide-react';
import {
  Page,
  Header,
  IconBox,
  Title,
  EmptyState,
} from './SectionPage.styles';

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
