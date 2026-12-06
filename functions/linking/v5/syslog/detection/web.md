# 웹 탐지로그

## 웹 메시지 템플릿 구조
```
[[${serviceName}]] [[${eventName}]]\n[[${serviceName}]] | [[${serverIp}]] | [[${serverName}]] | [[${filterCategoryName}]] | [[${webFilterOwaspCode}]] | [[${filterRiskLevelName}]] | [[${filterName}]] | [[${serverGroup}]] | [[${typeos}]] | [[${detectNationCode}]] | [[${detectIp}]] | [[${logStatus}]] | [[${logHost}]] | [[${logMethod}]] | [[${logUri}]] | [[${logRequestContentLength}]] | [[${logResponseContentLength}]] | [[${logConcurrentLogCount}]] | [[${isWebExtendsDetect}]] | [[${weblogTypes}]] | [[${detectDescription}]][# th:if="${isUseLogOrigin == '1'}"] | [[${logOrigin}]][/]\n
```

## 웹 메시지 파라미터 정의
|필드명| 변 수 명                       |  내용                                   |
|-----|----------------------------|----------------------------------------|
|_HEADER_ |serviceName                 | 대상 서비스 명 (웹)|
|_HEADER_ |eventName                   | 메시지 발생 구분 ( 탐지/방어/사용자로그 등)|
|_HEADER_ |serviceName                 | 대상 서비스 명 (웹)|
|_HEADER_ |serverIp                    | 대상 시스템 아이피 (에이전트)|
|_HEADER_ |serverName                  | 대상 시스템 이름 (에이전트)|
|_HEADER_ |filterCategoryName                   | 필터 카테고리 이름         |
|_HEADER_ |webFilterOwaspCode                   | OWASP Top 10 분류 코드 (예: A1, A3 등)         |
|_HEADER_ |filterRiskLevelName                   | 필터 위험 수준 이름 (예: Low, Medium, High, Critical)         |
|_HEADER_ |filterName                  | 필터 이름|
|_HEADER_ |serverGroup                   | 서버 그룹 이름         |
|_HEADER_ |typeos                   | 대상 시스템 OS 타입 (예: centos, ubuntu, windows)         |
|_HEADER_ |detectNationCode                   | 탐지 IP의 국가 코드 (예: KR, US, CN)         |
|_HEADER_ |detectIp                   | 공격 탐지 IP 주소         |
|_HEADER_ |logStatus                   | HTTP 응답 상태 코드 (예: 200, 404, 500)         |
|_HEADER_ |logHost                   | 요청 호스트 주소         |
|_HEADER_ |logMethod                   | HTTP 요청 메서드 (예: GET, POST, PUT)         |
|_HEADER_ |logUri                   | 요청 URI 경로         |
|_HEADER_ |logRequestContentLength                   | 요청 본문 콘텐츠 길이 (bytes)         |
|_HEADER_ |logResponseContentLength                   | 응답 본문 콘텐츠 길이 (bytes)         |
|_HEADER_ |logConcurrentLogCount                   | 동시 발생 로그 수         |
|_HEADER_ |weblogTypes                   | 웹 로그 탐지 유형 (예: detect_owasp, detect_waf)         |
|_HEADER_ |detectDescription           | 탐지된 공격 패턴 또는 페이로드 내용 |
|_HEADER_ |logOrigin                   | 전체 로그            |     


## 샘플로그
```
May 11 04:10:11 www.plura.io Plura 웹 탐지\n웹 | 172.16.20.13 | 010013-QA-Rocky9 | SQLI | A3 | Low | BOOLEAN : 취약한 유형 탈취 | default | centos | - | 172.16.20.192 | 404 | 172.16.20.13 | POST | /wordpress/wp-login.ph1 | 80 | 196 | 1 | false | [detect_owasp] | OR NOT 1502\=1502--\n

```
