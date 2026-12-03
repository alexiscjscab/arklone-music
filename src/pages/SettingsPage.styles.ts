import { Link } from 'react-router-dom';
import styled from 'styled-components';

export const Page = styled.section`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

export const Heading = styled.header`
  h1 {
    margin: 0;
    font-size: clamp(1.8rem, 4vw, 2.65rem);
    letter-spacing: -0.045em;
  }

  p {
    margin: 8px 0 0;
    color: #9296a8;
    font-size: 0.9rem;
  }
`;

export const Cards = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;

  @media (max-width: 700px) {
    grid-template-columns: 1fr;
  }
`;

export const Card = styled.section`
  min-width: 0;
  padding: 20px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 16px;
  background: rgba(18, 20, 32, 0.78);

  h2 {
    margin: 0;
    color: #ececf5;
    font-size: 1rem;
  }

  p {
    margin: 10px 0 0;
    color: #9296a8;
    font-size: 0.84rem;
    line-height: 1.6;
  }
`;

export const CardTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  color: #b7a4ff;
`;

export const Status = styled.p<{ $connected: boolean }>`
  color: ${({ $connected }) => ($connected ? '#83d7c3' : '#c8b7ff')} !important;
  font-weight: 650;
`;

export const ActionLink = styled(Link)`
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 16px;
  padding: 0 12px;
  border: 1px solid rgba(167, 142, 255, 0.26);
  border-radius: 10px;
  color: #e8e2ff;
  background: rgba(117, 88, 207, 0.2);
  font-size: 0.8rem;
  font-weight: 650;
  text-decoration: none;

  &:hover,
  &:focus-visible {
    border-color: rgba(167, 142, 255, 0.55);
    background: rgba(117, 88, 207, 0.36);
  }
`;

export const PrivacyNote = styled.p`
  margin: 0;
  padding: 14px 16px;
  border: 1px solid rgba(50, 200, 220, 0.13);
  border-radius: 12px;
  color: #a7bbc2;
  background: rgba(17, 26, 34, 0.42);
  font-size: 0.83rem;
  line-height: 1.6;
`;

