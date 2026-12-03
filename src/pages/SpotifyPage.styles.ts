import { ChevronDown } from 'lucide-react';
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

export const Notice = styled.p`
  margin: 0;
  padding: 12px 14px;
  border: 1px solid rgba(139, 92, 246, 0.16);
  border-radius: 12px;
  color: #b7b2cf;
  background: rgba(139, 92, 246, 0.055);
  font-size: 0.82rem;
  line-height: 1.55;
`;

export const ErrorMessage = styled.p`
  margin: 0;
  padding: 12px 14px;
  border: 1px solid rgba(255, 125, 145, 0.18);
  border-radius: 12px;
  color: #ffb8a8;
  background: rgba(255, 90, 110, 0.055);
  font-size: 0.84rem;
  line-height: 1.5;
`;

export const ConnectCard = styled.div`
  min-height: 240px;
  display: grid;
  place-items: center;
  padding: 28px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 20px;
  background:
    radial-gradient(circle at 50% 0%, rgba(139, 92, 246, 0.16), transparent 16rem),
    rgba(18, 20, 32, 0.8);
  text-align: center;

  h2 {
    margin: 14px 0 8px;
    color: #f0eff7;
    font-size: 1.2rem;
  }

  p {
    max-width: 470px;
    margin: 0 auto;
    color: #9296a8;
    font-size: 0.86rem;
    line-height: 1.6;
  }
`;

export const ConnectButton = styled.button`
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  margin-top: 20px;
  padding: 0 17px;
  border: 1px solid rgba(148, 116, 255, 0.4);
  border-radius: 11px;
  color: #fff;
  background: linear-gradient(135deg, #7250c8, #49358e);
  font-size: 0.87rem;
  font-weight: 700;

  &:disabled {
    cursor: wait;
    opacity: 0.6;
  }
`;

export const ConnectionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 17px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 15px;
  background: rgba(18, 20, 32, 0.82);

  @media (max-width: 500px) {
    align-items: flex-start;
    flex-direction: column;
  }
`;

export const ConnectionActions = styled.div`
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  gap: 8px;
`;

export const Profile = styled.div`
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
`;

export const Avatar = styled.div`
  width: 44px;
  height: 44px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  overflow: hidden;
  border: 1px solid rgba(139, 92, 246, 0.2);
  border-radius: 50%;
  color: #c3b4ff;
  background: rgba(139, 92, 246, 0.12);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

export const ProfileText = styled.div`
  min-width: 0;

  p {
    overflow: hidden;
    margin: 0;
    color: #f0eff7;
    font-size: 0.92rem;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    display: block;
    margin-top: 4px;
    color: #85899b;
    font-size: 0.77rem;
  }
`;

export const DisconnectButton = styled.button`
  min-height: 38px;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 7px;
  padding: 0 11px;
  border: 1px solid rgba(177, 181, 216, 0.12);
  border-radius: 10px;
  color: #a7a9b8;
  background: transparent;
  font-size: 0.8rem;

  &:hover {
    color: #ffffff;
    border-color: rgba(255, 125, 145, 0.25);
  }
`;

export const UpdatePermissionsButton = styled(DisconnectButton)`
  color: #c9b9ff;
  border-color: rgba(167, 142, 255, 0.24);
`;

export const PlayerCard = styled.section`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  border: 1px solid rgba(50, 200, 220, 0.13);
  border-radius: 14px;
  background: rgba(17, 26, 34, 0.45);

  @media (max-width: 600px) {
    align-items: flex-start;
    flex-direction: column;
  }
`;

export const PlayerInfo = styled.div`
  min-width: 0;

  strong {
    display: block;
    margin-bottom: 4px;
    color: #dceef0;
    font-size: 0.85rem;
  }

  span {
    display: block;
    overflow: hidden;
    color: #8999a0;
    font-size: 0.78rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const PlayerDetails = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 9px;

  span {
    display: inline-flex;
    overflow: visible;
    white-space: normal;
  }
`;

export const PlayerDetail = styled.span`
  padding: 4px 8px;
  border: 1px solid rgba(50, 200, 220, 0.14);
  border-radius: 999px;
  color: #a7c4c8;
  background: rgba(50, 200, 220, 0.06);
  font-size: 0.67rem;
`;

export const DetailTitleButton = styled.button`
  display: block;
  max-width: 100%;
  overflow: hidden;
  padding: 0;
  border: 0;
  color: #e5e6ef;
  background: transparent;
  font-size: 0.83rem;
  font-weight: 650;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    color: #c9b9ff;
  }
`;

export const SearchForm = styled.form`
  display: flex;
  gap: 10px;
`;

export const PlaylistCreateForm = styled.form`
  display: flex;
  gap: 10px;
  padding: 12px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 12px;
  background: rgba(18, 20, 32, 0.64);

  @media (max-width: 520px) {
    flex-wrap: wrap;
  }
`;

export const PlaylistNameInput = styled.input`
  min-width: 0;
  min-height: 40px;
  flex: 1;
  padding: 0 11px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 9px;
  color: #f1f1f6;
  background: rgba(9, 10, 18, 0.55);
  font-size: 0.83rem;

  &::placeholder {
    color: #777b8d;
  }
`;

export const CreatePlaylistButton = styled.button`
  min-height: 40px;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 0 12px;
  border: 1px solid rgba(167, 142, 255, 0.3);
  border-radius: 9px;
  color: #eee9ff;
  background: rgba(117, 88, 207, 0.4);
  font-size: 0.78rem;
  font-weight: 650;

  &:disabled {
    cursor: wait;
    opacity: 0.6;
  }
`;

export const SearchBox = styled.label`
  height: 44px;
  display: flex;
  flex: 1;
  align-items: center;
  gap: 10px;
  padding: 0 13px;
  border: 1px solid rgba(177, 181, 216, 0.11);
  border-radius: 11px;
  color: #85899a;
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

export const SearchButton = styled.button`
  width: 46px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid rgba(167, 142, 255, 0.26);
  border-radius: 11px;
  color: #e8e2ff;
  background: rgba(117, 88, 207, 0.62);

  &:disabled {
    cursor: wait;
    opacity: 0.6;
  }
`;

export const ContentGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 22px;

  @media (max-width: 850px) {
    grid-template-columns: 1fr;
  }
`;

const Section = styled.section`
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

  &:focus-visible {
    border-radius: 6px;
    outline: 2px solid #a98aff;
    outline-offset: 3px;
  }
`;

export const DisclosureCount = styled.span`
  color: #85899b;
  font-size: 0.76rem;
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
  display: ${({ $expanded }) => ($expanded ? 'flex' : 'none')};
  flex-direction: column;
  gap: 12px;
  margin-top: 12px;
`;

export const ItemList = styled.div`
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(177, 181, 216, 0.09);
  border-radius: 14px;
  overflow: hidden;
  background: rgba(16, 18, 29, 0.64);
`;

export const ListItem = styled.div`
  min-height: 64px;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 12px;

  & + & {
    border-top: 1px solid rgba(177, 181, 216, 0.07);
  }

  @media (max-width: 520px) {
    gap: 6px;
    padding: 8px;
  }
`;

export const ItemImage = styled.div`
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

export const ItemText = styled.div`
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

const IconButton = styled.button`
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 10px;
  color: #c5c7d2;
  background: rgba(255, 255, 255, 0.025);

  &:hover:not(:disabled) {
    color: #ffffff;
    border-color: rgba(139, 92, 246, 0.34);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }
`;

export const PlayTrackButton = styled(IconButton)`
  width: 34px;
  height: 34px;
  border: 0;
  color: #c9b9ff;
  background: transparent;
`;

export const SpotifyExternalLink = styled.a`
  width: 32px;
  height: 32px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 8px;
  color: #85899b;

  &:hover,
  &:focus-visible {
    color: #c9b9ff;
    background: rgba(139, 92, 246, 0.1);
  }
`;

export const LoadMoreButton = styled.button`
  width: 100%;
  min-height: 38px;
  margin-top: 12px;
  border: 1px solid rgba(139, 92, 246, 0.32);
  border-radius: 10px;
  color: #ded5ff;
  background: rgba(139, 92, 246, 0.09);
  font-size: 0.8rem;
  cursor: pointer;

  &:hover:not(:disabled),
  &:focus-visible {
    border-color: rgba(139, 92, 246, 0.6);
    background: rgba(139, 92, 246, 0.16);
  }

  &:disabled {
    cursor: wait;
    opacity: 0.6;
  }
`;

export const EmptyMessage = styled.p`
  margin: 0;
  padding: 16px;
  border: 1px dashed rgba(177, 181, 216, 0.12);
  border-radius: 12px;
  color: #85899b;
  font-size: 0.82rem;
  text-align: center;
`;

export const ResultSection = styled(Section)`
  grid-column: 1 / -1;
`;

export const SmallGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(145px, 1fr));
  gap: 10px;
`;

export const CatalogCard = styled.article`
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border: 1px solid rgba(177, 181, 216, 0.09);
  border-radius: 13px;
  background: rgba(16, 18, 29, 0.64);
`;

export const CatalogSelect = styled.button`
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 0;
  border: 0;
  color: inherit;
  background: transparent;
  text-align: left;

  img,
  > div {
    width: 100%;
    aspect-ratio: 1;
    display: grid;
    place-items: center;
    overflow: hidden;
    border-radius: 9px;
    color: #c3b4ff;
    background: linear-gradient(145deg, rgba(139, 92, 246, 0.28), #171827);
    object-fit: cover;
  }

  strong {
    overflow: hidden;
    color: #e5e6ef;
    font-size: 0.8rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    overflow: hidden;
    margin-top: -8px;
    color: #85899b;
    font-size: 0.72rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &:hover strong,
  &:focus-visible strong {
    color: #c9b9ff;
  }
`;

export const CatalogActions = styled.div`
  display: flex;
  justify-content: flex-end;
`;

export const PlaylistSuccess = styled.p`
  margin: -14px 0 0;
  color: #86d9bd;
  font-size: 0.78rem;
`;

export const PermissionNotice = styled.p`
  margin: 0;
  color: #aeb1bf;
  font-size: 0.78rem;
  line-height: 1.5;
`;

