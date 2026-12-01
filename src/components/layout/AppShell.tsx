import { useEffect, type PropsWithChildren } from 'react';
import styled from 'styled-components';
import { useLocalLibraryStore } from '../../features/local-library/store/localLibraryStore';
import { PlayerBar } from './PlayerBar';
import { Sidebar } from './Sidebar';

const Shell = styled.div`
  min-height: 100vh;
  color: #f5f6fb;
  background:
    radial-gradient(circle at 78% -10%, rgba(78, 74, 184, 0.13), transparent 26rem),
    linear-gradient(145deg, #090a12 0%, #0c0d18 55%, #090a12 100%);
`;

const ContentRegion = styled.div`
  min-height: 100vh;
  margin-left: 232px;
  padding-bottom: 112px;

  @media (max-width: 860px) {
    margin-left: 76px;
  }

  @media (max-width: 600px) {
    margin-left: 0;
    padding-bottom: 128px;
  }
`;

const Main = styled.main`
  width: min(1180px, calc(100% - 64px));
  margin: 0 auto;
  padding: 24px 0 48px;

  @media (max-width: 860px) {
    width: min(1180px, calc(100% - 40px));
  }

  @media (max-width: 600px) {
    width: calc(100% - 28px);
    padding-top: 18px;
  }
`;

export function AppShell({ children }: PropsWithChildren) {
  const hydrateLibrary = useLocalLibraryStore((state) => state.hydrate);

  useEffect(() => {
    void hydrateLibrary();
  }, [hydrateLibrary]);

  return (
    <Shell>
      <Sidebar />
      <ContentRegion>
        <Main>{children}</Main>
      </ContentRegion>
      <PlayerBar />
    </Shell>
  );
}
