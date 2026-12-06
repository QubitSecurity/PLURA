# 웹방화벽 차단 로그 (v6)

v5 의 「웹방화벽 방어 로그」(`(방어)웹방화벽`)에 해당합니다.

웹방화벽 탐지를 근거로 IP 차단(방어)이 동작해, 출발지 IP(`src`)가 차단 대상으로 등록되었음을 알리는 로그입니다. `cs6` 에는 근거가 된 요청의 원본 로그가 들어갑니다.

이 로그는 요청 한 건의 허용 · 차단 결과가 아닙니다. 근거가 된 요청이 탐지만 된 경우에는 `cs6` 의 `Status` 가 406 이 아니고 `Blocked` 가 없을 수 있습니다. 요청 자체가 차단되었는지는 `cs6` 의 `Blocked` 와 `Status` 로 판별합니다([v6 README](../../README.md) 3장).

## 메시지 형식

```
CEF:0|QubitSecurity|PLURA-XDR|6|(차단)웹방화벽|<필터 이름>|<위험도>|end=<발생 시각> cs1=<필터 이름> cs2=<필터 분류> src=<차단 대상 IP> dvc=<웹방화벽 IP> dst=<웹방화벽 이름> cs6=<원본 로그>
```

## 필드

| 필드 | 내용 | 예 |
|---|---|---|
| _헤더_ 로그 구분 + 서비스명 | `(차단)웹방화벽` | |
| _헤더_ 필터 이름 | 근거가 된 탐지 필터의 이름 | `공백 우회 공격` |
| _헤더_ 위험도 | 필터 위험도 | `4` |
| `end` | 이벤트 발생 시각 (UTC) | `Nov 04 2026 14:33:10` |
| `cs1` | 필터 이름 | `공백 우회 공격` |
| `cs2` | 필터 분류 | `SQLi` |
| `src` | 차단 대상 IP (공격자 IP) | `203.0.113.253` |
| `dvc` | 웹방화벽 서버 IP | `192.0.2.11` |
| `dst` | 웹방화벽 서버 이름 | `waf-01` |
| `cs6` | 근거가 된 요청의 원본 로그 (JSON) | |

## 샘플 로그

IP · 호스트 이름은 예시 값입니다.

근거가 된 요청이 탐지만 된 경우 (`Status` 404, `Blocked` 없음):

```
1 2026-11-04T14:33:10.884Z www.plura.io plura-relay - - - CEF:0|QubitSecurity|PLURA-XDR|6|(차단)웹방화벽|공백 우회 공격|4|end=Nov 04 2026 14:33:10 cs1=공백 우회 공격 cs2=SQLi src=203.0.113.253 dvc=192.0.2.11 dst=waf-01 cs6={&quot;Status&quot;:&quot;404&quot;,&quot;Request&quot;:&quot;GET /upgrade/detail.jsp/login/LoginSSO.jsp?id\=1%20UNION%20SELECT%20md5(999999999)%20as%20id%20from%20HrmResourceManager HTTP/1.1&quot;,&quot;User-Agent&quot;:&quot;Mozilla/5.0 (Debian; Linux i686) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36&quot;,&quot;X-Forwarded-For&quot;:&quot;203.0.113.253&quot;,&quot;Host&quot;:&quot;www.example.com&quot;,&quot;ModPlura-version&quot;:&quot;WAF/6.3.14(1.31.3)-170.rule&quot;,&quot;Method&quot;:&quot;GET&quot;,&quot;Remote-addr&quot;:&quot;192.0.2.1&quot;,&quot;Resp-Content-Type&quot;:&quot;text/html; charset\=utf-8&quot;,&quot;Uri&quot;:&quot;/upgrade/detail.jsp/login/LoginSSO.jsp&quot;,&quot;Request-date&quot;:&quot;04/Nov/2026:23:33:10.884 +0900&quot;,&quot;Resp-Content-Length&quot;:&quot;5140&quot;}
```

근거가 된 요청도 차단된 경우 (`Status` 406, `Blocked` `"1"`):

```
1 2026-11-06T05:44:43.862Z www.plura.io plura-relay - - - CEF:0|QubitSecurity|PLURA-XDR|6|(차단)웹방화벽|Next.js 미들웨어 인증 우회|5|end=Nov 06 2026 05:44:43 cs1=Next.js 미들웨어 인증 우회 cs2=접근 제어 취약점 src=198.51.100.100 dvc=192.0.2.11 dst=waf-01 cs6={&quot;Status&quot;:&quot;406&quot;,&quot;H-score&quot;:&quot;15&quot;,&quot;Request&quot;:&quot;GET /fly.toml HTTP/1.1&quot;,&quot;User-Agent&quot;:&quot;Mozilla/5.0 (compatible; ExampleBot/1.0)&quot;,&quot;Host&quot;:&quot;www.example.com&quot;,&quot;ModPlura-version&quot;:&quot;WAF/6.3.14(1.31.3)-170.rule&quot;,&quot;Method&quot;:&quot;GET&quot;,&quot;Remote-addr&quot;:&quot;192.0.2.1&quot;,&quot;Uri&quot;:&quot;/fly.toml&quot;,&quot;Resp-Content-Length&quot;:&quot;0&quot;,&quot;X-Forwarded-For&quot;:&quot;198.51.100.100&quot;,&quot;Request-date&quot;:&quot;06/Nov/2026:14:44:43.862 +0900&quot;,&quot;Blocked&quot;:&quot;1&quot;}
```
