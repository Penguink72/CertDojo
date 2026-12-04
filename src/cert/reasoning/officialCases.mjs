// Explicit contracts bound to the exact A13 source question and option sequence.
// expected is test-only; never passed to the solver.
export const officialCases = [
    {
        "id": "00700-01-004",
        "prompt": "設計圖上註明 1/100 是表示實物為圖上尺寸之多少倍？",
        "choices": [
            "100",
            "10",
            "1/10",
            "1/100"
        ],
        "answerIndex": 0,
        "model": "scale",
        "known": {
            "drawingMm": 1,
            "scale": 100
        },
        "target": "actualMm",
        "expected": 100,
        "note": "比例尺題採 1 mm 圖長作比例基準，不是原題新增的已知數值。"
    },
    {
        "id": "00700-01-035",
        "prompt": "以 1/100 比例尺量測單位為米之圖樣，量得 10 毫米之線條，其實際長度應為多少米？",
        "choices": [
            "0.1",
            "1",
            "10",
            "100"
        ],
        "answerIndex": 1,
        "model": "scale",
        "known": {
            "drawingMm": 10,
            "scale": 100
        },
        "target": "actualM",
        "expected": 1
    },
    {
        "id": "00700-03-019",
        "prompt": "三用電表測量電阻時，若範圍選擇開關置於 R×10，指針的指示值為 50Ω，實際的電阻值為多少Ω？",
        "choices": [
            "50",
            "500",
            "5000",
            "50000"
        ],
        "answerIndex": 1,
        "model": "ohmmeter",
        "known": {
            "reading": 50,
            "range": 10
        },
        "target": "R",
        "expected": 500
    },
    {
        "id": "00700-03-025",
        "prompt": "內阻為 9Ω之 100mA 直流電流表，如欲擴大量測範圍，測量 1A 之負載電流，需並聯多少Ω之分流器？",
        "choices": [
            "99",
            "19",
            "10",
            "1"
        ],
        "answerIndex": 3,
        "model": "shunt",
        "known": {
            "meterI": 0.1,
            "meterR": 9,
            "totalI": 1
        },
        "target": "shuntR",
        "expected": 1
    },
    {
        "id": "00700-03-026",
        "prompt": "如下圖所示，電流表內阻為 1Ω，其滿刻度電流為 10 毫安，當並聯 1/9Ω的分流器時，可量測的線路電流最大值為多少毫安？",
        "choices": [
            "400",
            "300",
            "200",
            "100"
        ],
        "answerIndex": 3,
        "model": "shunt",
        "known": {
            "meterI": 0.01,
            "meterR": 1,
            "shuntR": 0.1111111111111111
        },
        "target": "totalI",
        "expected": 0.1,
        "note": "答案要求 mA；0.1 A = 100 mA。"
    },
    {
        "id": "00700-03-031",
        "prompt": "在交流串聯電路中，如 R=3Ω，X=4Ω，其總阻抗應為多少Ω？",
        "choices": [
            "1",
            "5",
            "7",
            "12"
        ],
        "answerIndex": 1,
        "model": "series-ac",
        "known": {
            "R": 3,
            "X": 4
        },
        "target": "Z",
        "expected": 5
    },
    {
        "id": "00700-03-032",
        "prompt": "以 100/5 比流器附安培表測量某負載電流，如比流器二次側之電流值為 2安，負載電流為多少安？",
        "choices": [
            "10",
            "20",
            "30",
            "40"
        ],
        "answerIndex": 3,
        "model": "ct",
        "known": {
            "ctRatedPrimary": 100,
            "ctRatedSecondary": 5,
            "ctSecondary": 2
        },
        "target": "ctPrimary",
        "expected": 40
    },
    {
        "id": "00700-03-033",
        "prompt": "比流器的二次額定電流為 5A，如其二次側迴路的阻抗值為 0.4Ω時，該比流器之負擔為多少伏安？",
        "choices": [
            "16",
            "10",
            "8",
            "4"
        ],
        "answerIndex": 1,
        "model": "ct-burden",
        "known": {
            "I": 5,
            "Z": 0.4
        },
        "target": "S",
        "expected": 10
    },
    {
        "id": "00700-03-035",
        "prompt": "已知 R 1 ＝2Ω，R 2 ＝R 3 ＝4Ω，其並聯總電阻為多少Ω？",
        "choices": [
            "1",
            "2",
            "4",
            "8"
        ],
        "answerIndex": 0,
        "model": "parallel3",
        "known": {
            "R1": 2,
            "R2": 4,
            "R3": 4
        },
        "target": "R",
        "expected": 1
    },
    {
        "id": "00700-03-036",
        "prompt": "直流電壓 100 伏加在 20Ω電阻之兩端，流過電阻的電流為多少 A？",
        "choices": [
            "5",
            "10",
            "15",
            "20"
        ],
        "answerIndex": 0,
        "model": "dc",
        "known": {
            "V": 100,
            "R": 20
        },
        "target": "I",
        "expected": 5
    },
    {
        "id": "00700-03-053",
        "prompt": "瓦特表配合比壓器（PT）及比流器（CT）使用時，已知 PT 的電壓比為3300/110，CT 之電流比為 50/5，該電表實際量測值應乘以",
        "choices": [
            "300",
            "150",
            "100",
            "75"
        ],
        "answerIndex": 0,
        "model": "ct-pt",
        "known": {
            "ptPrimary": 3300,
            "ptSecondary": 110,
            "ctRatedPrimary": 50,
            "ctRatedSecondary": 5
        },
        "target": "multiplier",
        "expected": 300
    },
    {
        "id": "00700-03-054",
        "prompt": "有 150 伏特之直流電壓表其內阻為 170kΩ，希望能測到 300 伏特時，需串聯多少 kΩ之電阻？",
        "choices": [
            "100",
            "170",
            "240",
            "340"
        ],
        "answerIndex": 1,
        "model": "voltmeter",
        "known": {
            "meterV": 150,
            "meterR": 170000,
            "totalV": 300
        },
        "target": "seriesR",
        "expected": 170000,
        "note": "答案要求 kΩ；170000 Ω = 170 kΩ。"
    },
    {
        "id": "00700-11-001",
        "prompt": "三相四極鼠籠式轉子感應電動機在外加電源頻率 60 赫（Hz）時，轉速為1710rpm，則轉子導體所感應的電源頻率為多少赫（Hz）？",
        "choices": [
            "3",
            "6",
            "30",
            "60"
        ],
        "answerIndex": 0,
        "model": "motor",
        "known": {
            "f": 60,
            "poles": 4,
            "Nr": 1710
        },
        "target": "fr",
        "expected": 3
    },
    {
        "id": "00700-11-007",
        "prompt": "某三相感應電動機，電源頻率為 60Hz，滿載轉速為 1140rpm，該電動機極數 P 和轉差率 S 各為多少？",
        "choices": [
            "P=2，S=0.683",
            "P=4，S=0.376",
            "P=6，S=0.05",
            "P=8，S=0.267"
        ],
        "answerIndex": 2,
        "model": "motor",
        "known": {
            "f": 60,
            "poles": 6,
            "Nr": 1140
        },
        "target": "slip",
        "expected": 0.05,
        "note": "6 極是由本題選項及正常運轉條件選出的候選，不是僅憑轉速唯一反推；本模型驗證其轉差率。"
    },
    {
        "id": "00700-11-043",
        "prompt": "三相四極 60 赫（Hz）的感應電動機轉子轉速為 1773rpm 時，轉差率等於多少％？",
        "choices": [
            "1",
            "1.5",
            "2",
            "2.7"
        ],
        "answerIndex": 1,
        "model": "motor",
        "known": {
            "f": 60,
            "poles": 4,
            "Nr": 1773
        },
        "target": "slipPct",
        "expected": 1.5
    }
];

export function contractForQuestion(question) {
    if (question.type !== 'multiple_choice') return null;
    const c = officialCases.find((item) => item.id === question.id);
    if (!c || c.prompt.trim() !== question.prompt.trim() || c.answerIndex !== question.answerIndex ||
        c.choices.length !== question.choices.length ||
        !c.choices.every((choice,index) => choice.trim() === question.choices[index].trim())) return null;
    return {model:c.model,known:{...c.known},target:c.target,note:c.note};
}
