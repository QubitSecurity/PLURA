# 웹방화벽 탐지 로그 (v6)

웹방화벽 필터에 탐지된 요청 한 건마다 전송하는 로그입니다. 웹방화벽이 차단한 요청과, 차단 없이 탐지만 한 요청이 모두 `(탐지)웹방화벽` 으로 전송됩니다.

공통 규칙(Syslog 헤더, 이스케이프, `cs6` 읽는 법)과 차단 판별 기준은 [v6 README](../../README.md) 를 참고하세요.

## 메시지 형식

```
CEF:0|QubitSecurity|PLURA-XDR|6|(탐지)웹방화벽|<필터 이름>|<위험도>|end=<발생 시각> cs1=<요청 쿼리> cs2=<요청 경로> cs3=<Referer> cs4=<요청 본문> cs5=<필터 분류> Name=<필터 이름> request=<요청 경로> src=<클라이언트 IP> dvc=<웹방화벽 IP> dst=<웹방화벽 이름> dhost=<요청 Host> requestMethod=<메소드> requestCookies=<Cookie> requestClientApplication=<User-Agent> categoryOutcome=<응답 상태 코드> requestContext=<요청 Content-Type> sourceTranslatedAddress=<X-Forwarded-For> in=<요청 크기> out=<응답 크기> cs6=<원본 로그>
```

## 필드

| 필드 | 내용 | 예 |
|---|---|---|
| _헤더_ 로그 구분 + 서비스명 | `(탐지)웹방화벽` | |
| _헤더_ 필터 이름 | 탐지한 필터의 이름 | `제한 파일 접근` |
| _헤더_ 위험도 | 필터 위험도 | `4` |
| `end` | 이벤트 발생 시각 (UTC) | `Nov 06 2026 05:45:41` |
| `cs1` | 요청 쿼리 | |
| `cs2` | 요청 경로 (URI) | `/.git/HEAD` |
| `cs3` | Referer | |
| `cs4` | 요청 본문 | |
| `cs5` | 필터 분류 | `LFI` |
| `Name` | 필터 이름 | `제한 파일 접근` |
| `request` | 요청 경로 (URI) | `/.git/HEAD` |
| `src` | 클라이언트(공격자) IP | `198.51.100.245` |
| `dvc` | 웹방화벽 서버 IP | `192.0.2.12` |
| `dst` | 웹방화벽 서버 이름 | `waf-02` |
| `dhost` | 요청 Host | `192.0.2.12` |
| `requestMethod` | 요청 메소드 | `GET` |
| `requestCookies` | 요청 Cookie | |
| `requestClientApplication` | User-Agent | `Mozilla/5.0 …` |
| `categoryOutcome` | 응답 HTTP 상태 코드 | `406` |
| `requestContext` | 요청 Content-Type | |
| `sourceTranslatedAddress` | X-Forwarded-For | |
| `in` | 요청 크기 | |
| `out` | 응답 크기 | |
| `cs6` | 원본 로그 (JSON) | |

## 차단 여부 판별

v5 의 `act` 필드는 v6 에서 출력하지 않습니다. `cs6` 의 `Blocked` 와 응답 코드로 판별합니다.

| `cs6.Blocked` | 응답 코드 (`categoryOutcome` · `cs6.Status`) | 판별 |
|---|---|---|
| `"1"` | `406` | 차단 (v5 `act=BLOCK`) |
| 없음 | 원본 서버의 응답 코드 | 허용(탐지) (v5 `act=DETECT`) |

자세한 기준은 [v6 README](../../README.md) 3장에 있습니다.

## 참고

- 값이 없는 필드는 빈 값으로 출력합니다. `in` · `out` 처럼 확장 필드가 비어 있을 때는 `cs6` 의 `Req-Content-Length` · `Resp-Content-Length` 등 원본 로그 값을 사용해 주세요.
- 요청 · 응답의 상세 값은 `cs6` 을 기준으로 읽는 것을 권장합니다.

## 샘플 로그

IP · 호스트 이름은 예시 값입니다. 차단된 요청(406, `Blocked` `"1"`)의 예입니다.

```
1 2026-11-06T05:45:41.375Z www.plura.io plura-relay - - - CEF:0|QubitSecurity|PLURA-XDR|6|(탐지)웹방화벽|제한 파일 접근|4|end=Nov 06 2026 05:45:41 cs1= cs2=/.git/HEAD cs3= cs4= cs5=LFI Name=제한 파일 접근 request=/.git/HEAD src=198.51.100.245 dvc=192.0.2.12 dst=waf-02 dhost=192.0.2.12 requestMethod=GET requestCookies= requestClientApplication=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 categoryOutcome=406 requestContext= sourceTranslatedAddress=  in= out= cs6={&quot;Status&quot;:&quot;406&quot;,&quot;H-score&quot;:&quot;30&quot;,&quot;Request&quot;:&quot;GET /.git/HEAD HTTP/1.1&quot;,&quot;User-Agent&quot;:&quot;Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36&quot;,&quot;Host&quot;:&quot;192.0.2.12&quot;,&quot;ModPlura-version&quot;:&quot;WAF/6.3.14(1.31.3)-170.rule&quot;,&quot;Method&quot;:&quot;GET&quot;,&quot;Remote-addr&quot;:&quot;198.51.100.245&quot;,&quot;Uri&quot;:&quot;/.git/HEAD&quot;,&quot;Request-date&quot;:&quot;06/Nov/2026:14:45:41.375 +0900&quot;,&quot;Blocked&quot;:&quot;1&quot;,&quot;Resp-Content-Length&quot;:&quot;0&quot;}
```
