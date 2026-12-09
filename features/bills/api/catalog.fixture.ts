// a slice of the live /kash/bills/catalog answer, for tests
export const liveCatalog = {
  catalog: {
    airtime: [
      {
        code: "BIL099",
        name: "MTN Nigeria",
        short: "MTN",
        provider: "flutterwave",
        items: [{ code: "AT099", billerCode: "BIL099", name: "Airtime", feeNgn: "0.00" }],
      },
      {
        code: "BIL102",
        name: "GLO NIGERIA",
        short: "Glo",
        provider: "flutterwave",
        items: [{ code: "AT133", billerCode: "BIL102", name: "Airtime", feeNgn: "0.00" }],
      },
    ],
    data: [
      {
        code: "BIL108",
        name: "MTN DATA BUNDLE",
        short: "MTN",
        provider: "flutterwave",
        items: [
          {
            code: "MD141",
            billerCode: "BIL108",
            name: "MTN 100 MB DATA BUNDLE",
            amountNgn: "100.00",
            feeNgn: "0.00",
          },
          {
            code: "MD489",
            billerCode: "BIL108",
            name: "MTN 1GB data purchase (1 day)",
            amountNgn: "500.00",
            feeNgn: "0.00",
            validity: "1s",
          },
          {
            code: "MD490",
            billerCode: "BIL108",
            name: "MTN 6GB data purchase (7 days)",
            amountNgn: "2500.00",
            feeNgn: "0.00",
            validity: "7s",
          },
          {
            code: "MD501",
            billerCode: "BIL108",
            name: "MTN 1.2GB+2GB Youtube",
            amountNgn: "1500.00",
            feeNgn: "0.00",
            validity: "30s",
          },
          {
            code: "MD777",
            billerCode: "BIL108",
            name: "MTN 400GB",
            amountNgn: "90000.00",
            feeNgn: "0.00",
            validity: "90s",
          },
        ],
      },
    ],
    electricity: [
      {
        code: "BIL113",
        name: "IKEJA DISCO ELECTRICITY BILLS",
        short: "Ikeja Electric (IKEDC)",
        provider: "flutterwave",
        items: [
          { code: "UB159", billerCode: "BIL113", name: "Prepaid", feeNgn: "100.00" },
          { code: "UB160", billerCode: "BIL113", name: "Postpaid", feeNgn: "100.00" },
        ],
      },
    ],
    cable: [
      {
        code: "BIL122",
        name: "GOTV",
        short: "GOtv",
        provider: "flutterwave",
        items: [
          {
            code: "CB185",
            billerCode: "BIL122",
            name: "GOtv SMALLIE (Monthly)",
            amountNgn: "1900.00",
            feeNgn: "100.00",
            validity: "0s",
          },
          {
            code: "CB486",
            billerCode: "BIL122",
            name: "GOtv Jinja",
            amountNgn: "3900.00",
            feeNgn: "100.00",
            validity: "30",
          },
        ],
      },
    ],
  },
};
