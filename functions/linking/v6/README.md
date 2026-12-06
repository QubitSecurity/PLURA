# PLURA-XDR v6 Syslog 연동 — CEF 로그 명세

PLURA-XDR v6 이 Syslog 연동으로 전송하는 CEF 로그의 형식입니다.

- 적용 대상: CEF 헤더가 `CEF:0|QubitSecurity|PLURA-XDR|6|` 으로 시작하는 로그
- v5(`CEF:0|QubitSecurity|Plura|5|`) 명세: [../cef](../cef)

## 1. 메시지 구조

```
1 2026-11-06T05:45:41.375Z www.plura.io plura-relay - - - CEF:0|QubitSecurity|PLURA-XDR|6|(탐지)웹방화벽|제한 파일 접근|4|end=Nov 06 2026 05:45:41 cs1= cs2=/.git/HEAD … cs6={…}
```

한 줄은 Syslog 헤더, CEF 헤더, 확장 필드 순서로 이루어집니다.

### 1-1. Syslog 헤더 (RFC 5424)

| 항목 | 예 | 설명 |
|---|---|---|
| 시각 | `2026-11-06T05:45:41.375Z` | 이벤트 발생 시각. UTC, 밀리초 |
| 호스트 | `www.plura.io` | 전송 호스트 |
| 프로그램 | `plura-relay` | 전송 프로그램 |

### 1-2. CEF 헤더

```
CEF:0|QubitSecurity|PLURA-XDR|6|<로그 구분><서비스명>|<필터 이름>|<위험도>|
```

| 위치 | 값 | 설명 |
|---|---|---|
| Device Vendor | `QubitSecurity` | 고정 |
| Device Product | `PLURA-XDR` | 고정 (v5: `Plura`) |
| Device Version | `6` | 고정 (v5: `5`) |
| Device Event Class ID | `(탐지)웹방화벽` 등 | 로그 구분 + 서비스명. 로그 구분의 뜻은 3장 |
| Name | 필터 이름 | 탐지한 필터의 이름 |
| Severity | 위험도 | 필터 위험도 |

### 1-3. 확장 필드 공통 규칙

- `키=값` 을 공백으로 구분합니다. 필드 순서는 로그 유형마다 고정입니다.
- 값이 없는 필드는 키만 출력합니다(예: `cs1= cs2=/path`). v5 는 `-` 를 출력했습니다.
- 값에 들어 있는 `=` 는 `\=` 로, `"` `<` `>` `&` `'` 는 HTML 엔티티(`&quot;` `&lt;` `&gt;` `&amp;` `&#39;`)로 출력합니다.
- `end` 는 이벤트 발생 시각이며 `MMM dd yyyy HH:mm:ss` 형식의 UTC 입니다.
- `cs6`(원본 로그)은 항상 마지막 필드입니다. 값 안에 공백이 있으므로 `cs6=` 부터 줄 끝까지를 값으로 읽습니다.

## 2. v5 와 달라진 점

| 항목 | v5 | v6 |
|---|---|---|
| CEF 헤더 | `Plura\|5` | `PLURA-XDR\|6` |
| 로그 구분 | `(탐지)` · `(방어)` | `(탐지)` · `(차단)` |
| `act` 필드 (웹방화벽 · 데이터유출 탐지 로그) | `act=BLOCK` 또는 `act=DETECT` | 출력하지 않음. `cs6` 의 `Blocked` 로 판별(3장) |
| 값이 없는 필드 | `-` | 빈 값 |
| Syslog 헤더 | `Jun 16 12:45:00 <IP> plura.notice:` | RFC 5424, `www.plura.io plura-relay`, 시각 UTC |

## 3. 탐지와 차단 판별 기준

### 3-1. CEF 헤더의 로그 구분

| 로그 구분 | 뜻 |
|---|---|
| `(탐지)` | 필터에 탐지된 요청의 탐지 로그입니다. 웹방화벽이 차단한 요청과, 차단 없이 탐지만 한 요청이 모두 `(탐지)` 로 전송됩니다. |
| `(차단)` | 탐지를 근거로 IP 차단(방어)이 동작해 출발지 IP(`src`)가 차단 대상으로 등록되었음을 알리는 로그입니다. v5 의 `(방어)` 로그에 해당합니다. `cs6` 에는 근거가 된 요청의 원본 로그가 들어갑니다. |

로그 구분은 요청 한 건의 허용 · 차단 결과가 아닙니다. 요청이 실제로 차단되었는지는 3-2 의 기준으로 판별합니다.

### 3-2. 요청 단위 판별 — `cs6` 의 `Blocked` 와 `Status`

| `cs6.Blocked` | `cs6.Status` | 판별 |
|---|---|---|
| `"1"` | `406` | **차단** — 웹방화벽이 요청을 차단하고 406 으로 응답함 |
| 없음 | 원본 서버의 응답 코드 (200 · 404 · 500 등) | **허용(탐지)** — 차단 없이 원본 웹 서버로 전달됨 |
| `"1"` | `406` 이 아님 | **허용(탐지)** — 차단 대상으로 판정했으나, 웹방화벽이 탐지 모드로 운영 중이어서 차단하지 않음 |

- `Blocked` 는 차단으로 판정한 요청에만 `"1"` 로 기록합니다. 그 밖의 요청에는 키 자체가 없습니다(`"0"` 으로 기록하지 않습니다).
- `406` 은 웹방화벽이 요청을 차단할 때 직접 반환하는 응답 코드입니다.
- `Blocked` 가 없는 로그의 `Status` 는 원본 웹 서버가 반환한 응답 코드입니다.
- 탐지 로그에서는 `categoryOutcome` 필드로도 응답 코드를 확인할 수 있습니다.

### 3-3. v5 `act` 필드와의 대응

| v5 | v6 |
|---|---|
| `act=BLOCK` | `cs6.Blocked` 가 `"1"` |
| `act=DETECT` | `cs6.Blocked` 없음 |

### 3-4. 로그 유형별 정리

| 로그 유형 | 판별 |
|---|---|
| `(탐지)웹방화벽` | 3-2 기준으로 차단 / 허용(탐지)을 판별합니다. |
| `(탐지)데이터유출` | 데이터유출 필터는 응답(상태 코드 · 크기 · 본문)까지 확인해 정보 노출을 기록하는 탐지 전용 필터입니다. 요청을 차단하지 않으므로 허용(탐지)입니다. |
| `(차단)웹방화벽` | 출발지 IP 가 차단 대상으로 등록된 이벤트입니다. 근거가 된 요청 자체가 차단되었는지는 `cs6` 을 3-2 기준으로 판별합니다. |

## 4. `cs6` (원본 로그) 읽는 법

`cs6` 은 웹방화벽이 기록한 원본 로그(JSON)입니다. 1-3 의 규칙에 따라 이스케이프되어 있으므로 다음 순서로 읽습니다.

1. `cs6=` 뒤부터 줄 끝까지를 잘라 냅니다.
2. `\=` 를 `=` 로 바꿉니다.
3. HTML 엔티티를 원래 문자로 되돌립니다(`&quot;` → `"` 등).
4. JSON 으로 파싱합니다.

| 키 | 내용 |
|---|---|
| `Request` | 요청 라인 (메소드 · 경로와 쿼리 · 프로토콜) |
| `Method` | 요청 메소드 |
| `Uri` | 요청 경로 |
| `Host` | 요청 Host 헤더 |
| `User-Agent` | User-Agent 헤더 |
| `Remote-addr` | 웹방화벽에 연결한 IP. 앞단에 프록시 · L4 가 있으면 그 장비의 IP |
| `X-Forwarded-For` | X-Forwarded-For 헤더 |
| `Post-body` | 요청 본문 |
| `Req-Content-Type` · `Req-Content-Length` | 요청 Content-Type · 크기 |
| `Status` | 응답 상태 코드 |
| `Resp-Content-Type` · `Resp-Content-Length` | 응답 Content-Type · 크기 |
| `Blocked` | 차단으로 판정한 요청이면 `"1"` (3-2) |
| `H-score` | 탐지 점수 |
| `Request-date` | 요청 시각. 서버 로컬 시각과 UTC 오프셋 (예: `06/Nov/2026:14:45:41.375 +0900`) |
| `ModPlura-version` | 웹방화벽 모듈 · 룰 버전 |

- 값은 모두 문자열입니다.
- 키는 값이 있을 때만 들어가고, 순서는 고정되어 있지 않습니다. 키 이름으로 읽어 주세요.
- 새 키가 추가될 수 있으므로, 모르는 키는 무시하도록 구성하는 것을 권장합니다.

## 5. 문서 목록

### v6 실제 로그로 확인한 문서

| 로그 | 문서 |
|---|---|
| `(탐지)웹방화벽` | [cef/detection/waf.md](cef/detection/waf.md) |
| `(탐지)데이터유출` | [cef/detection/data_breach.md](cef/detection/data_breach.md) |
| `(차단)웹방화벽` | [cef/defense/waf.md](cef/defense/waf.md) |

### v5 필드 구성을 v6 헤더 기준으로 옮긴 문서 (v6 샘플 로그는 추후 수록)

| 로그 | 문서 |
|---|---|
| 웹 탐지 | [cef/detection/web.md](cef/detection/web.md) |
| 호스트 탐지 | [cef/detection/host.md](cef/detection/host.md) |
| 마이터 탐지 | [cef/detection/attck.md](cef/detection/attck.md) |
| 네트워크 탐지 | [cef/detection/network.md](cef/detection/network.md) |
| 상관분석 탐지 | [cef/detection/correlation_analysis.md](cef/detection/correlation_analysis.md) |
| 계정탈취 탐지 | [cef/detection/account_acquisition.md](cef/detection/account_acquisition.md) |
| 응용프로그램 탐지 | [cef/detection/application_default.md](cef/detection/application_default.md) |
| 사용 로그 | [cef/detection/custom.md](cef/detection/custom.md) |
| 호스트 차단 | [cef/defense/host.md](cef/defense/host.md) |
| 계정탈취 차단 | [cef/defense/account_acquisition.md](cef/defense/account_acquisition.md) |
| 데이터유출 차단 | [cef/defense/data_breach.md](cef/defense/data_breach.md) |
