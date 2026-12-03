import { ChevronDown } from 'lucide-react';
import styled from 'styled-components';

export const Page = styled.section`
  display: flex;
  flex-direction: column;
  gap: 22px;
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

export const SummaryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;

  @media (max-width: 600px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
`;

export const SummaryCard = styled.div`
  min-width: 0;
  padding: 14px 16px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 13px;
  background: rgba(18, 20, 32, 0.68);

  strong {
    display: block;
    color: #eeeafc;
    font-size: 1.15rem;
  }

  span {
    display: block;
    overflow: hidden;
    margin-top: 4px;
    color: #85899b;
    font-size: 0.76rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const Toolbar = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;

  @media (max-width: 600px) {
    align-items: stretch;
    flex-direction: column;
  }
`;

export const SourceFilters = styled.div`
  display: flex;
  flex: 0 0 auto;
  gap: 6px;
  padding: 4px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 12px;
  background: rgba(18, 20, 32, 0.68);
`;

export const FilterButton = styled.button<{ $active: boolean }>`
  min-height: 34px;
  padding: 0 11px;
  border: 0;
  border-radius: 9px;
  color: ${({ $active }) => ($active ? '#e9e1ff' : '#969aae')};
  background: ${({ $active }) => ($active ? 'rgba(139, 92, 246, 0.2)' : 'transparent')};
  font-size: 0.79rem;
  font-weight: 650;

  &:hover {
    color: #ffffff;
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
  min-width: 174px;
  height: 42px;
  padding: 0 12px;
  border: 1px solid rgba(177, 181, 216, 0.11);
  border-radius: 11px;
  color: #d7d4e4;
  background: rgba(18, 20, 32, 0.88);
  font-size: 0.8rem;

  &:focus-visible {
    outline: 2px solid #a98aff;
    outline-offset: 2px;
  }

  @media (max-width: 600px) {
    width: 100%;
  }
`;

export const Section = styled.section`
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

export const SectionHeading = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;

  h2 {
    margin: 0;
    color: #e5e6ef;
    font-size: 1rem;
  }

  span {
    color: #85899b;
    font-size: 0.76rem;
  }
`;

export const DisclosureSection = styled(Section)`
  gap: 0;
`;

export const DisclosureButton = styled.button`
  width: 100%;
  min-height: 42px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0;
  border: 0;
  color: inherit;
  background: transparent;
  text-align: left;

  h2 {
    flex: 1;
    margin: 0;
    color: #e5e6ef;
    font-size: 1rem;
  }

  span {
    color: #85899b;
    font-size: 0.76rem;
  }

  &:focus-visible {
    border-radius: 6px;
    outline: 2px solid #a98aff;
    outline-offset: 3px;
  }
`;

export const DisclosureChevron = styled(ChevronDown)<{ $expanded: boolean }>`
  flex: 0 0 auto;
  color: #a98aff;
  transform: rotate(${({ $expanded }) => ($expanded ? '180deg' : '0deg')});
  transition: transform 160ms ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const DisclosureContent = styled.div<{ $expanded: boolean }>`
  display: ${({ $expanded }) => ($expanded ? 'block' : 'none')};
  margin-top: 12px;
`;

export const TrackList = styled.div`
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(177, 181, 216, 0.09);
  border-radius: 14px;
  overflow: hidden;
  background: rgba(16, 18, 29, 0.64);
`;

export const TrackRow = styled.div`
  min-height: 66px;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 12px;

  & + & {
    border-top: 1px solid rgba(177, 181, 216, 0.07);
  }

  @media (max-width: 600px) {
    gap: 6px;
    padding: 8px;
  }
`;

export const TrackArtwork = styled.div`
  width: 44px;
  height: 44px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  overflow: hidden;
  border-radius: 8px;
  color: #c3b4ff;
  background: rgba(139, 92, 246, 0.12);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

export const TrackText = styled.div`
  min-width: 0;
  flex: 1;

  strong,
  span {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  strong {
    color: #e5e6ef;
    font-size: 0.83rem;
    font-weight: 650;
  }

  span {
    margin-top: 4px;
    color: #85899b;
    font-size: 0.75rem;
  }
`;

export const TrackDuration = styled.span`
  color: #a4a7b5;
  font-variant-numeric: tabular-nums;
  font-size: 0.78rem;

  @media (max-width: 600px) {
    display: none;
  }
`;

export const IconButton = styled.button`
  width: 34px;
  height: 34px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border: 0;
  border-radius: 9px;
  color: #b7a5ff;
  background: transparent;

  &:hover,
  &:focus-visible {
    color: #ffffff;
    background: rgba(139, 92, 246, 0.14);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }
`;

export const CollectionGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(145px, 1fr));
  gap: 11px;
`;

export const CollectionCard = styled.button`
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 11px;
  border: 1px solid rgba(177, 181, 216, 0.09);
  border-radius: 13px;
  color: inherit;
  background: rgba(16, 18, 29, 0.64);
  text-align: left;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    border-color: rgba(139, 92, 246, 0.38);
    outline: none;
  }

  strong,
  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  strong {
    color: #e5e6ef;
    font-size: 0.8rem;
  }

  span {
    margin-top: -6px;
    color: #85899b;
    font-size: 0.72rem;
  }
`;

export const CollectionArtwork = styled.div`
  width: 100%;
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 9px;
  color: #c3b4ff;
  background: linear-gradient(145deg, rgba(139, 92, 246, 0.28), #171827);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

export const EmptyState = styled.div`
  min-height: 150px;
  display: grid;
  place-items: center;
  padding: 22px;
  border: 1px dashed rgba(177, 181, 216, 0.13);
  border-radius: 15px;
  color: #85899b;
  background: rgba(18, 20, 32, 0.35);
  text-align: center;

  strong {
    display: block;
    margin-bottom: 5px;
    color: #d9d8e4;
    font-size: 0.9rem;
  }

  p {
    margin: 0;
    font-size: 0.8rem;
    line-height: 1.5;
  }
`;

export const Notice = styled.p`
  margin: 0;
  padding: 12px 14px;
  border: 1px solid rgba(139, 92, 246, 0.16);
  border-radius: 12px;
  color: #b7b2cf;
  background: rgba(139, 92, 246, 0.055);
  font-size: 0.82rem;
  line-height: 1.5;
`;

export const ErrorNotice = styled(Notice)`
  border-color: rgba(255, 125, 145, 0.18);
  color: #ffb8a8;
  background: rgba(255, 90, 110, 0.055);
`;

export const ActionLink = styled.button`
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-top: 12px;
  padding: 0 13px;
  border: 1px solid rgba(167, 142, 255, 0.26);
  border-radius: 10px;
  color: #e8e2ff;
  background: rgba(117, 88, 207, 0.35);
  font-size: 0.8rem;
  font-weight: 650;
`;

export const LoadMoreButton = styled.button`
  min-height: 38px;
  display: inline-flex;
  align-self: center;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 14px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 10px;
  color: #aeb1bf;
  background: rgba(255, 255, 255, 0.025);
  font-size: 0.8rem;

  &:disabled {
    cursor: wait;
    opacity: 0.6;
  }
`;

