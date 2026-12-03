import { Link } from 'react-router-dom';
import styled from 'styled-components';

export const Page = styled.section`
  display: flex;
  flex-direction: column;
  gap: 22px;
`;

export const BackLink = styled(Link)`
  width: fit-content;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #9c9fb0;
  text-decoration: none;
  font-size: 0.84rem;

  &:hover {
    color: #e8e5f5;
  }
`;

export const Heading = styled.header`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;

  h1 {
    margin: 0;
    overflow-wrap: anywhere;
    font-size: clamp(1.8rem, 4vw, 2.65rem);
    letter-spacing: -0.045em;
  }

  p {
    margin: 8px 0 0;
    color: #9296a8;
    font-size: 0.87rem;
  }
`;

export const DeleteButton = styled.button`
  height: 40px;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  border: 1px solid rgba(255, 125, 145, 0.17);
  border-radius: 10px;
  color: #ff9aa8;
  background: rgba(255, 90, 110, 0.06);
  font-size: 0.82rem;

  &:hover {
    background: rgba(255, 90, 110, 0.12);
  }
`;

export const AddForm = styled.form`
  display: flex;
  gap: 10px;

  @media (max-width: 550px) {
    flex-direction: column;
  }
`;

export const TrackSelect = styled.select`
  height: 42px;
  min-width: 0;
  flex: 1;
  padding: 0 12px;
  border: 1px solid rgba(177, 181, 216, 0.12);
  border-radius: 11px;
  color: #d7d8e2;
  background: #141624;
  font-size: 0.84rem;
`;

export const AddButton = styled.button`
  height: 42px;
  padding: 0 15px;
  border: 1px solid rgba(167, 142, 255, 0.3);
  border-radius: 11px;
  color: #f5f2ff;
  background: rgba(117, 88, 207, 0.7);
  font-size: 0.84rem;
  font-weight: 650;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }
`;

export const Message = styled.p`
  margin: -10px 0 0;
  color: #ffb8a8;
  font-size: 0.84rem;
`;

export const TrackList = styled.div`
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(177, 181, 216, 0.09);
  border-radius: 16px;
  overflow: hidden;
  background: rgba(16, 18, 29, 0.64);
`;

export const TrackRow = styled.article<{ $active: boolean }>`
  min-height: 70px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 40px 40px;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  background: ${({ $active }) => ($active ? 'rgba(139, 92, 246, 0.06)' : 'transparent')};

  & + & {
    border-top: 1px solid rgba(177, 181, 216, 0.07);
  }
`;

export const TrackMain = styled.div`
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 11px;
`;

export const Artwork = styled.div`
  width: 44px;
  height: 44px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  overflow: hidden;
  border: 1px solid rgba(177, 181, 216, 0.12);
  border-radius: 9px;
  color: #d7ceff;
  background: linear-gradient(145deg, rgba(139, 92, 246, 0.5), #171827 72%);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

export const TrackText = styled.div`
  min-width: 0;

  p {
    overflow: hidden;
    margin: 0;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  p:first-child {
    margin-bottom: 4px;
    color: #eaebf3;
    font-size: 0.86rem;
    font-weight: 650;
  }

  p:last-child {
    color: #85899b;
    font-size: 0.77rem;
  }
`;

export const IconButton = styled.button`
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 9px;
  color: #9296a8;
  background: transparent;

  &:hover,
  &:focus-visible {
    color: #ffffff;
    background: rgba(139, 92, 246, 0.12);
  }
`;

export const EmptyState = styled.div`
  min-height: 230px;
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
    margin: 0;
    font-size: 0.85rem;
  }
`;

