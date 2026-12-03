import styled from 'styled-components';

export const Panel = styled.section`
  position: absolute;
  right: 12px;
  bottom: calc(100% + 10px);
  width: min(440px, calc(100vw - 32px));
  max-height: min(72vh, 620px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgba(177, 181, 216, 0.16);
  border-radius: 16px;
  color: #eceef6;
  background: rgba(17, 19, 31, 0.98);
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.48);
  backdrop-filter: blur(20px);

  @media (max-width: 600px) {
    right: -1px;
    width: calc(100vw - 16px);
    max-height: min(68vh, 560px);
  }
`;

export const Header = styled.header`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px 16px 12px;
  border-bottom: 1px solid rgba(177, 181, 216, 0.1);

  > div {
    min-width: 0;
    flex: 1;
  }

  h2 {
    overflow: hidden;
    margin: 0;
    color: #f0edf8;
    font-size: 0.98rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  p {
    overflow: hidden;
    margin: 5px 0 0;
    color: #9296a8;
    font-size: 0.78rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const CloseButton = styled.button`
  width: 30px;
  height: 30px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  margin: -4px -4px 0 0;
  border: 0;
  border-radius: 8px;
  color: #aeb1bf;
  background: transparent;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    color: #ffffff;
    background: rgba(139, 92, 246, 0.16);
  }
`;

export const Content = styled.div`
  min-height: 100px;
  overflow: auto;
  padding: 14px 18px 18px;
  overscroll-behavior: contain;
`;

export const Status = styled.p`
  margin: 16px 0;
  color: #aeb1bf;
  font-size: 0.86rem;
  line-height: 1.6;
  text-align: center;
`;

export const RetryButton = styled.button`
  display: block;
  margin: 12px auto 0;
  padding: 8px 12px;
  border: 1px solid rgba(167, 142, 255, 0.3);
  border-radius: 9px;
  color: #e8e2ff;
  background: rgba(117, 88, 207, 0.2);
  font-size: 0.78rem;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    background: rgba(117, 88, 207, 0.36);
  }
`;

export const LyricsLines = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 4px 0 12px;
`;

export const LyricsLine = styled.p<{ $active: boolean }>`
  margin: 0;
  color: ${({ $active }) => ($active ? '#ffffff' : '#9da1b2')};
  font-size: ${({ $active }) => ($active ? '1.05rem' : '0.94rem')};
  font-weight: ${({ $active }) => ($active ? 700 : 500)};
  line-height: 1.55;
  transition: color 160ms ease, font-size 160ms ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const PlainLyrics = styled.pre`
  margin: 0;
  color: #d7d4e4;
  font-family: inherit;
  font-size: 0.92rem;
  line-height: 1.75;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`;

export const Attribution = styled.a`
  display: block;
  width: fit-content;
  margin: 14px auto 0;
  color: #85899a;
  font-size: 0.7rem;
  text-decoration: none;

  &:hover,
  &:focus-visible {
    color: #c9b9ff;
    text-decoration: underline;
  }
`;
