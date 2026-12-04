import styled from 'styled-components';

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

export const InstallButton = styled.button`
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
  font: inherit;
  font-size: 0.8rem;
  font-weight: 650;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    border-color: rgba(167, 142, 255, 0.55);
    background: rgba(117, 88, 207, 0.36);
  }
`;

export const Instructions = styled.div`
  margin-top: 16px;
  color: #c8c9d4;
  font-size: 0.82rem;

  ol {
    margin: 8px 0 0;
    padding-left: 20px;
    color: #9296a8;
    line-height: 1.6;
  }
`;

export const Message = styled.p`
  margin-top: 16px !important;
`;
