# 웹 탐지 로그 (v6)

> v5 명세의 필드 구성을 v6 헤더(`PLURA-XDR|6`) 기준으로 옮긴 문서입니다. v6 샘플 로그는 추후 수록합니다.

공통 규칙은 [v6 README](../../README.md) 를 참고하세요.

## 메시지 형식

```
CEF:0|QubitSecurity|PLURA-XDR|6|(탐지)<서비스명>|<필터 이름>|<위험도>|end=<발생 시각> cs1=<요청 쿼리> cs2=<요청 경로> cs3=<Referer> cs4=<요청 본문> cs5=<필터 분류> Name=<필터 이름> request=<요청 경로> src=<클라이언트 IP> dvc=<대상 시스템 IP> dst=<대상 시스템 이름> dhost=<요청 Host> requestMethod=<메소드> requestCookies=<Cookie> requestClientApplication=<User-Agent> categoryOutcome=<응답 상태 코드> requestContext=<요청 Content-Type> sourceTranslatedAddress=<X-Forwarded-For> in=<요청 크기> out=<응답 크기> cs6=<원본 로그>
```

## 필드

| 필드 | 내용 |
|---|---|
| _헤더_ 로그 구분 + 서비스명 | `(탐지)` + 대상 서비스명 |
| _헤더_ 필터 이름 | 탐지한 필터의 이름 |
| _헤더_ 위험도 | 필터 위험도 |
| `end` | 이벤트 발생 시각 |
| `cs1` | 요청 쿼리 |
| `cs2` | 요청 경로 (URI) |
| `cs3` | Referer |
| `cs4` | 요청 본문 |
| `cs5` | 필터 분류 |
| `Name` | 필터 이름 |
| `request` | 요청 경로 (URI) |
| `src` | 클라이언트(공격자) IP |
| `dvc` | 대상 시스템 IP (에이전트) |
| `dst` | 대상 시스템 이름 (에이전트) |
| `dhost` | 요청 Host |
| `requestMethod` | 요청 메소드 |
| `requestCookies` | 요청 Cookie |
| `requestClientApplication` | User-Agent |
| `categoryOutcome` | 응답 HTTP 상태 코드 |
| `requestContext` | 요청 Content-Type |
| `sourceTranslatedAddress` | X-Forwarded-For |
| `in` | 요청 크기 |
| `out` | 응답 크기 |
| `cs6` | 원본 로그 |
