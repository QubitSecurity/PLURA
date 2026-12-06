# 데이터유출 탐지 로그 (v6)

데이터유출 필터에 탐지된 요청 한 건마다 전송하는 로그입니다.

데이터유출 필터는 요청과 응답(상태 코드 · 크기 · 본문)을 함께 확인해 정보 노출을 기록하는 탐지 전용 필터입니다. 요청을 차단하지 않으므로, 이 로그는 허용(탐지)으로 처리합니다.

공통 규칙(Syslog 헤더, 이스케이프, `cs6` 읽는 법)과 차단 판별 기준은 [v6 README](../../README.md) 를 참고하세요.

## 메시지 형식

```
CEF:0|QubitSecurity|PLURA-XDR|6|(탐지)데이터유출|<필터 이름>|<위험도>|end=<발생 시각> cs1=<요청 쿼리> cs2=<요청 경로> cs3=<Referer> cs4=<요청 본문> cs5=<필터 분류> Name=<필터 이름> request=<요청 경로> src=<클라이언트 IP> dvc=<웹방화벽 IP> dst=<웹방화벽 이름> dhost=<요청 Host> requestMethod=<메소드> requestCookies=<Cookie> requestClientApplication=<User-Agent> categoryOutcome=<응답 상태 코드> requestContext=<요청 Content-Type> sourceTranslatedAddress=<X-Forwarded-For> in=<요청 크기> out=<응답 크기> cs6=<원본 로그>
```

## 필드

| 필드 | 내용 | 예 |
|---|---|---|
| _헤더_ 로그 구분 + 서비스명 | `(탐지)데이터유출` | |
| _헤더_ 필터 이름 | 탐지한 필터의 이름 | `IIS 상세 오류 페이지` |
| _헤더_ 위험도 | 필터 위험도 | `4` |
| `end` | 이벤트 발생 시각 (UTC) | `Nov 06 2026 08:25:11` |
| `cs1` | 요청 쿼리 | |
| `cs2` | 요청 경로 (URI) | |
| `cs3` | Referer | |
| `cs4` | 요청 본문 | |
| `cs5` | 필터 분류 | `오류/디버그 정보` |
| `Name` | 필터 이름 | `IIS 상세 오류 페이지` |
| `request` | 요청 경로 (URI) | |
| `src` | 클라이언트 IP | `203.0.113.38` |
| `dvc` | 웹방화벽 서버 IP | `192.0.2.11` |
| `dst` | 웹방화벽 서버 이름 | `waf-01` |
| `dhost` | 요청 Host | |
| `requestMethod` | 요청 메소드 | |
| `requestCookies` | 요청 Cookie | |
| `requestClientApplication` | User-Agent | |
| `categoryOutcome` | 응답 HTTP 상태 코드 | |
| `requestContext` | 요청 Content-Type | |
| `sourceTranslatedAddress` | X-Forwarded-For | |
| `in` | 요청 크기 | |
| `out` | 응답 크기 | |
| `cs6` | 원본 로그 (JSON) | |

## 참고

- v5 의 `act` 필드는 v6 에서 출력하지 않습니다.
- 데이터유출 탐지 로그는 요청 경로 · 메소드 · 응답 코드 등 확장 필드가 빈 값으로 출력될 수 있습니다. 이 값들은 `cs6` 의 `Uri` · `Method` · `Status` · `Host` · `X-Forwarded-For` 등 원본 로그에서 읽어 주세요.
- `cs6.Status` 는 원본 웹 서버가 반환한 응답 코드입니다.

## 샘플 로그

IP · 호스트 이름 · 메일 주소는 예시 값입니다.

```
1 2026-11-06T08:25:11.985Z www.plura.io plura-relay - - - CEF:0|QubitSecurity|PLURA-XDR|6|(탐지)데이터유출|IIS 상세 오류 페이지|4|end=Nov 06 2026 08:25:11 cs1= cs2= cs3= cs4= cs5=오류/디버그 정보 Name=IIS 상세 오류 페이지 request= src=203.0.113.38 dvc=192.0.2.11 dst=waf-01 dhost= requestMethod= requestCookies= requestClientApplication= categoryOutcome= requestContext= sourceTranslatedAddress=  in= out= cs6={&quot;Status&quot;:&quot;404&quot;,&quot;Post-body&quot;:&quot;&lt;Autodiscover xmlns\=&#39;http://schemas.microsoft.com/exchange/autodiscover/outlook/requestschema/2006&#39;&gt;&lt;Request&gt;&lt;EMailAddress&gt;user@example.com&lt;/EMailAddress&gt;&lt;AcceptableResponseSchema&gt;http://schemas.microsoft.com/exchange/autodiscover/outlook/responseschema/2006a&lt;/AcceptableResponseSchema&gt;&lt;/Request&gt;&lt;/Autodiscover&gt;&quot;,&quot;Request&quot;:&quot;POST /AutoDiscover/autodiscover.xml HTTP/1.1&quot;,&quot;User-Agent&quot;:&quot;Microsoft Office/16.0 (Windows NT 10.0; Microsoft Word 16.0.19231; Pro)&quot;,&quot;Host&quot;:&quot;www.example.com&quot;,&quot;ModPlura-version&quot;:&quot;WAF/6.3.14(1.31.3)-170.rule&quot;,&quot;Method&quot;:&quot;POST&quot;,&quot;Remote-addr&quot;:&quot;192.0.2.1&quot;,&quot;Resp-Content-Type&quot;:&quot;text/html; charset\=utf-8&quot;,&quot;Uri&quot;:&quot;/AutoDiscover/autodiscover.xml&quot;,&quot;Resp-Content-Length&quot;:&quot;5047&quot;,&quot;Req-Content-Length&quot;:&quot;317&quot;,&quot;Req-Content-Type&quot;:&quot;text/xml; charset\=utf-8&quot;,&quot;X-Forwarded-For&quot;:&quot;203.0.113.38&quot;,&quot;Request-date&quot;:&quot;06/Nov/2026:17:25:11.985 +0900&quot;}
```
