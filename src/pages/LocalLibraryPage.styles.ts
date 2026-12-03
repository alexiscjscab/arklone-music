import styled from 'styled-components';

export const Page = styled.section`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

export const HeadingRow = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;

  @media (max-width: 600px) {
    align-items: flex-start;
    flex-direction: column;
  }
`;

export const Title = styled.h1`
  margin: 0;
  font-size: clamp(1.8rem, 4vw, 2.65rem);
  letter-spacing: -0.045em;
`;

export const Description = styled.p`
  margin: 8px 0 0;
  color: #9296a8;
  font-size: 0.9rem;
`;

export const ImportButton = styled.button`
  height: 44px;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 0 16px;
  border: 1px solid rgba(167, 142, 255, 0.36);
  border-radius: 12px;
  color: #f5f2ff;
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.85), rgba(103, 78, 196, 0.86));
  box-shadow: 0 8px 22px rgba(100, 72, 196, 0.17);
  font-size: 0.87rem;
  font-weight: 700;
  transition: filter 150ms ease;

  &:hover:not(:disabled) {
    filter: brightness(1.12);
  }

  &:focus-visible {
    outline: 2px solid #c4b3ff;
    outline-offset: 3px;
  }

  &:disabled {
    cursor: wait;
    opacity: 0.7;
  }
`;

export const HiddenFileInput = styled.input`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  clip-path: inset(50%);
`;

export const ImportError = styled.p`
  margin: -12px 0 0;
  color: #ffb8a8;
  font-size: 0.84rem;
`;

export const Toolbar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;

  @media (max-width: 600px) {
    align-items: stretch;
    flex-direction: column;
  }
`;

export const SearchBox = styled.label`
  height: 42px;
  display: flex;
  flex: 1;
  align-items: center;
  gap: 10px;
  padding: 0 13px;
  border: 1px solid rgba(177, 181, 216, 0.11);
  border-radius: 11px;
  color: #82869a;
  background: rgba(18, 20, 32, 0.76);

  &:focus-within {
    border-color: rgba(139, 92, 246, 0.42);
  }
`;

export const SearchInput = styled.input`
  width: 100%;
  border: 0;
  outline: 0;
  color: #f1f1f6;
  background: transparent;
  font-size: 0.86rem;

  &::placeholder {
    color: #777b8d;
  }
`;

export const SortSelect = styled.select`
  height: 42px;
  min-width: 150px;
  padding: 0 12px;
  border: 1px solid rgba(177, 181, 216, 0.11);
  border-radius: 11px;
  color: #c6c8d3;
  background: #141624;
  font-size: 0.84rem;
`;

export const FilterButton = styled.button<{ $active: boolean }>`
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 13px;
  border: 1px solid ${({ $active }) => ($active ? 'rgba(139, 92, 246, 0.4)' : 'rgba(177, 181, 216, 0.11)')};
  border-radius: 11px;
  color: ${({ $active }) => ($active ? '#c9b9ff' : '#a6a9b8')};
  background: ${({ $active }) => ($active ? 'rgba(139, 92, 246, 0.1)' : 'rgba(18, 20, 32, 0.76)')};
  font-size: 0.84rem;
`;

export const Summary = styled.p`
  margin: -8px 0 0;
  color: #777b8d;
  font-size: 0.8rem;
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
  min-height: 76px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(90px, 0.5fr) 70px 38px 38px;
  align-items: center;
  gap: 16px;
  padding: 10px 16px;
  background: ${({ $active }) => ($active ? 'rgba(139, 92, 246, 0.06)' : 'transparent')};

  & + & {
    border-top: 1px solid rgba(177, 181, 216, 0.07);
  }

  &:hover {
    background: rgba(255, 255, 255, 0.018);
  }

  @media (max-width: 600px) {
    grid-template-columns: minmax(0, 1fr) 46px 34px 34px;
    gap: 6px;
    padding: 10px;
  }
`;

export const TrackMain = styled.div`
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
`;

export const Artwork = styled.div`
  width: 48px;
  height: 48px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  overflow: hidden;
  border: 1px solid rgba(177, 181, 216, 0.12);
  border-radius: 10px;
  color: rgba(230, 224, 255, 0.82);
  background:
    radial-gradient(circle at 75% 15%, rgba(52, 200, 220, 0.46), transparent 35%),
    linear-gradient(145deg, rgba(139, 92, 246, 0.5), #171827 72%);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

export const TrackText = styled.div`
  min-width: 0;
`;

export const TrackTitle = styled.p`
  overflow: hidden;
  margin: 0 0 4px;
  color: #eaebf3;
  font-size: 0.88rem;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const TrackSubtitle = styled.p`
  overflow: hidden;
  margin: 0;
  color: #85899b;
  font-size: 0.77rem;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Album = styled.p`
  overflow: hidden;
  margin: 0;
  color: #8d91a2;
  font-size: 0.8rem;
  text-overflow: ellipsis;
  white-space: nowrap;

  @media (max-width: 600px) {
    display: none;
  }
`;

export const Duration = styled.p`
  margin: 0;
  color: #a4a7b5;
  font-variant-numeric: tabular-nums;
  font-size: 0.8rem;
  text-align: right;
`;

export const RemoveButton = styled.button`
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 9px;
  color: #777b8d;
  background: transparent;

  &:hover,
  &:focus-visible {
    color: #ff8e9b;
    background: rgba(255, 90, 110, 0.08);
  }
`;

export const PlaybackButton = styled.button<{ $active: boolean }>`
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 9px;
  color: ${({ $active }) => ($active ? '#c8b7ff' : '#85899b')};
  background: transparent;

  &:hover,
  &:focus-visible {
    color: #ffffff;
    background: rgba(139, 92, 246, 0.12);
  }
`;

export const EmptyState = styled.div`
  min-height: 280px;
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
  margin: -8px 0 0;
  color: #74788b;
  font-size: 0.78rem;
  line-height: 1.5;
`;

