// src/components/ShowKeyword.tsx
import React, { useEffect, useState } from 'react';
import axios from 'axios';

// [1] API에서 내려오는 키워드 객체 타입 정의
interface Keyword {
  keywordId: number;
  keywordName: string;
  keywordPrompt: string;
}

interface ShowKeywordProps {
  totalTurns: number;            // 게임 시작 시 전체 턴 수
  apiBaseUrl?: string;           // API 기본 URL (기본값: localhost)
}

const ShowKeyword: React.FC<ShowKeywordProps> = ({
  totalTurns,
  apiBaseUrl = import.meta.env.VITE_WAS_URL,
}) => {
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchKeywords = async () => {
      try {
        const response = await axios.get(`${apiBaseUrl}/api/v1/keyword/random?keywordCount=${totalTurns}`);
        setKeywords(response.data); // 배열 형태로 받아온다고 가정
        setError(null);
      } catch (err) {
        setError('❗ 키워드를 불러오지 못했습니다.');
      }
    };

    fetchKeywords();
  }, [totalTurns, apiBaseUrl]);

  if (error) return <div>{error}</div>;
  if (!keywords.length) return <div>⏳ 키워드 로딩 중...</div>;

  return (
    <div style={{ border: '2px solid #333', borderRadius: '8px', padding: '12px' }}>
      <h4 style={{ marginBottom: '10px' }}>📝 전체 키워드 ({totalTurns}턴)</h4>
      <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
        {keywords.map((kw, idx) => (
          <li key={kw.keywordId ?? idx} style={{ padding: '4px 0' }}>
            <strong>턴 {idx + 1}:</strong> {kw.keywordName}
            {/* 필요하면 <div style={{color:'#777'}}>{kw.keywordPrompt}</div> */}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ShowKeyword;
