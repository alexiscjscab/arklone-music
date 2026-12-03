import styled from 'styled-components';

export const Page = styled.section`
  min-height: 420px;
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

export const Header = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

export const IconBox = styled.div`
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(139, 92, 246, 0.18);
  border-radius: 13px;
  color: #ad98f6;
  background: rgba(139, 92, 246, 0.08);
`;

export const Title = styled.h1`
  margin: 0;
  font-size: clamp(1.7rem, 4vw, 2.5rem);
  letter-spacing: -0.035em;
`;

export const EmptyState = styled.div`
  min-height: 280px;
  display: grid;
  place-items: center;
  border: 1px dashed rgba(177, 181, 216, 0.12);
  border-radius: 18px;
  color: #85899a;
  background: rgba(18, 20, 32, 0.38);
  text-align: center;
`;

