import { Link } from 'react-router-dom';
import styled from 'styled-components';

export const Page = styled.section`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

export const Heading = styled.div`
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

export const CreateForm = styled.form`
  display: flex;
  gap: 10px;

  @media (max-width: 500px) {
    align-items: stretch;
    flex-direction: column;
  }
`;

export const NameInput = styled.input`
  min-width: 0;
  height: 44px;
  flex: 1;
  padding: 0 13px;
  border: 1px solid rgba(177, 181, 216, 0.12);
  border-radius: 11px;
  outline: 0;
  color: #f1f1f6;
  background: rgba(18, 20, 32, 0.76);

  &:focus {
    border-color: rgba(139, 92, 246, 0.42);
  }

  &::placeholder {
    color: #777b8d;
  }
`;

export const CreateButton = styled.button`
  height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 16px;
  border: 1px solid rgba(167, 142, 255, 0.36);
  border-radius: 11px;
  color: #f5f2ff;
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.85), rgba(103, 78, 196, 0.86));
  font-size: 0.86rem;
  font-weight: 700;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }
`;

export const Message = styled.p`
  margin: -12px 0 0;
  color: #ffb8a8;
  font-size: 0.84rem;
`;

export const PlaylistGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 14px;
`;

export const PlaylistCard = styled(Link)`
  min-height: 158px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 18px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 16px;
  color: inherit;
  text-decoration: none;
  background:
    radial-gradient(circle at 90% 5%, rgba(50, 200, 220, 0.1), transparent 9rem),
    rgba(18, 20, 32, 0.82);
  transition: border-color 150ms ease, transform 150ms ease;

  &:hover {
    transform: translateY(-2px);
    border-color: rgba(139, 92, 246, 0.3);
  }

  &:focus-visible {
    outline: 2px solid #a98aff;
    outline-offset: 3px;
  }
`;

export const CardTop = styled.div`
  display: flex;
  justify-content: space-between;
  color: #a894ec;
`;

export const PlaylistName = styled.h2`
  overflow: hidden;
  margin: 0 0 6px;
  color: #eceef6;
  font-size: 1rem;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const TrackCount = styled.p`
  margin: 0;
  color: #85899a;
  font-size: 0.8rem;
`;

export const EmptyState = styled.div`
  min-height: 250px;
  display: grid;
  place-items: center;
  padding: 24px;
  border: 1px dashed rgba(177, 181, 216, 0.13);
  border-radius: 18px;
  color: #85899b;
  background: rgba(18, 20, 32, 0.35);
  text-align: center;

  svg {
    margin-bottom: 12px;
    color: #a28ce8;
  }

  h2 {
    margin: 0 0 6px;
    color: #e5e6ef;
    font-size: 1.05rem;
  }

  p {
    max-width: 380px;
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.6;
  }
`;

export const Notice = styled.p`
  margin: 0;
  color: #74788b;
  font-size: 0.78rem;
  line-height: 1.5;
`;

