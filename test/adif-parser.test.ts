import { AdifFormatter, AdifParser } from '../src/adif-parser';
import * as fs from 'fs';

describe('AdifParser', () => {
  it('can parse a basic ADI', () => {
    expect(
      AdifParser.parseAdi(`<CALL:6>J72IMS <QSO_DATE:8>20200328 <eor>
<CALL:4>KK9A <QSO_DATE:8>20200329 <eor>`),
    ).toEqual({
      records: [
        {
          call: 'J72IMS',
          qso_date: '20200328',
        },
        {
          call: 'KK9A',
          qso_date: '20200329',
        },
      ],
    });
  });

  it('can parse a basic ADI with a header', () => {
    expect(
      AdifParser.parseAdi(`Generated on 2011-11-22 at 02:15:23Z for WN4AZY

<adif_ver:5>3.0.5
<programid:7>MonoLog
<USERDEF1:8:N>QRP_ARCI
<USERDEF2:19:E>SweaterSize,{S,M,L}

<USERDEF3:15>ShoeSize,{5:20}
<EOH>
<CALL:6>J72IMS <QSO_DATE:8>20200328 <eor>
<CALL:4>KK9A <QSO_DATE:8>20200329 <eor>`),
    ).toEqual({
      header: {
        text: 'Generated on 2011-11-22 at 02:15:23Z for WN4AZY',
        adif_ver: '3.0.5',
        programid: 'MonoLog',
        userdef1: 'QRP_ARCI',
        userdef2: 'SweaterSize,{S,M,L}',
        userdef3: 'ShoeSize,{5:20}',
      },
      records: [
        {
          call: 'J72IMS',
          qso_date: '20200328',
        },
        {
          call: 'KK9A',
          qso_date: '20200329',
        },
      ],
    });
  });

  it('can parse degenerate examples', () => {
    expect(AdifParser.parseAdi(``)).toEqual({});
    expect(AdifParser.parseAdi(`<eor>`)).toEqual({});
    expect(AdifParser.parseAdi(` <eoh>`)).toEqual({ header: { text: '' } });
  });

  it('can detect a header with no plain-text preamble', () => {
    expect(
      AdifParser.parseAdi(`<adif_ver:5>3.1.0<eoh><call:4>KK9A<eor>`),
    ).toEqual({
      header: {
        text: '',
        adif_ver: '3.1.0',
      },
      records: [
        {
          call: 'KK9A',
        },
      ],
    });
  });

  it('can throw for fields with no width', () => {
    expect(() =>
      AdifParser.parseAdi(`<CALL:6>J72IMS <QSO_DATE>20200328`),
    ).toThrow('Encountered field tag without enough parts near char 15');
  });

  it('can read fields with a negative width as empty', () => {
    // Reaches back to the start of its own tag
    expect(
      AdifParser.parseAdi(`<CALL:-9>J72IMS <BAND:3>20m <eor>
<CALL:4>KK9A <eor>`),
    ).toEqual({ records: [{ call: '', band: '20m' }, { call: 'KK9A' }] });

    // Reaches back into the previous record
    expect(
      AdifParser.parseAdi(`<CALL:6>J72IMS <eor>
<CALL:-30>KK9A <BAND:3>20m <eor>`),
    ).toEqual({ records: [{ call: 'J72IMS' }, { call: '', band: '20m' }] });
  });

  it('can read fields with a non-numeric width as empty', () => {
    expect(
      AdifParser.parseAdi(`<CALL:abc>J72IMS <BAND:3>20m <eor>
<CALL:4>KK9A <eor>`),
    ).toEqual({ records: [{ call: '', band: '20m' }, { call: 'KK9A' }] });
  });

  it('can parse an ADI that ends in the middle of a tag', () => {
    expect(
      AdifParser.parseAdi(`Generated on 2011-11-22 at 02:15:23Z for WN4AZY
<EOH>
<CALL:6>J72IMS <QSO_DATE:8>20200328 <eor>
<CALL:4>KK9A <QSO_DA`),
    ).toEqual({
      header: { text: 'Generated on 2011-11-22 at 02:15:23Z for WN4AZY' },
      records: [{ call: 'J72IMS', qso_date: '20200328' }, { call: 'KK9A' }],
    });
  });

  it('can ignore type indicators', () => {
    expect(
      AdifParser.parseAdi(`<CALL:6:s>J72IMS <QSO_DATE:8:d>20200328`),
    ).toEqual({
      records: [
        {
          call: 'J72IMS',
          qso_date: '20200328',
        },
      ],
    });
  });

  it('can parse the ADI sample from the ADIF spec', () => {
    const fileContent = fs.readFileSync('test/data/spec-sample.adi', {
      encoding: 'ascii',
    });
    const expected = fs.readFileSync('test/data/spec-sample.json', {
      encoding: 'utf8',
    });
    expect(AdifParser.parseAdi(fileContent)).toEqual(JSON.parse(expected));
  });

  it('can parse an ADI from QRZ.com', () => {
    const fileContent = fs.readFileSync('test/data/qrz.adi', {
      encoding: 'ascii',
    });
    const expected = fs.readFileSync('test/data/qrz.json', {
      encoding: 'utf8',
    });
    expect(AdifParser.parseAdi(fileContent)).toEqual(JSON.parse(expected));
  });

  it('can parse an ADI from WSJT-X', () => {
    const fileContent = fs.readFileSync('test/data/wsjtx.adi', {
      encoding: 'ascii',
    });
    const expected = fs.readFileSync('test/data/wsjtx.json', {
      encoding: 'utf8',
    });
    expect(AdifParser.parseAdi(fileContent)).toEqual(JSON.parse(expected));
  });

  it('can parse an ADI from JS8Call', () => {
    const fileContent = fs.readFileSync('test/data/js8call.adi', {
      encoding: 'ascii',
    });
    const expected = fs.readFileSync('test/data/js8call.json', {
      encoding: 'utf8',
    });
    expect(AdifParser.parseAdi(fileContent)).toEqual(JSON.parse(expected));
  });

  it('can parse an ADI from Logbook of the World', () => {
    const fileContent = fs.readFileSync('test/data/lotw.adi', {
      encoding: 'ascii',
    });
    const expected = fs.readFileSync('test/data/lotw.json', {
      encoding: 'utf8',
    });
    console.log(JSON.stringify(AdifParser.parseAdi(fileContent)));
    expect(AdifParser.parseAdi(fileContent)).toEqual(JSON.parse(expected));
  });
});

describe('AdifFormatter', () => {
  it('can format a basic ADI', () => {
    expect(
      AdifFormatter.formatAdi({
        records: [
          {
            call: 'J72IMS',
            qso_date: '20200328',
          },
          {
            call: 'KK9A',
            qso_date: '20200329',
          },
        ],
      }),
    ).toEqual(`<call:6>J72IMS
<qso_date:8>20200328
<eor>

<call:4>KK9A
<qso_date:8>20200329
<eor>
`);
  });

  it('can format a basic ADI with a header', () => {
    expect(
      AdifFormatter.formatAdi({
        header: {
          text: 'Generated on 2011-11-22 at 02:15:23Z for WN4AZY',
          adif_ver: '3.0.5',
          programid: 'MonoLog',
          userdef1: 'QRP_ARCI',
          userdef2: 'SweaterSize,{S,M,L}',
          userdef3: 'ShoeSize,{5:20}',
        },
        records: [
          {
            call: 'J72IMS',
            qso_date: '20200328',
          },
          {
            call: 'KK9A',
            qso_date: '20200329',
          },
        ],
      }),
    ).toEqual(`Generated on 2011-11-22 at 02:15:23Z for WN4AZY
<adif_ver:5>3.0.5
<programid:7>MonoLog
<userdef1:8>QRP_ARCI
<userdef2:19>SweaterSize,{S,M,L}
<userdef3:15>ShoeSize,{5:20}
<eoh>

<call:6>J72IMS
<qso_date:8>20200328
<eor>

<call:4>KK9A
<qso_date:8>20200329
<eor>
`);
  });

  it('can format the same ADI twice without changing its header', () => {
    const header = { text: 'My Log', adif_ver: '3.1.4' };
    const obj = { header, records: [{ call: 'W1AW' }] };
    const original = JSON.parse(JSON.stringify(obj));
    const expected =
      'My Log\n<adif_ver:5>3.1.4\n<eoh>\n\n<call:4>W1AW\n<eor>\n';

    for (let i = 0; i < 2; i++) {
      expect(AdifFormatter.formatAdi(obj)).toEqual(expected);
      expect(obj.header).toBe(header);
      expect(obj).toStrictEqual(original);
    }
  });

  it('can format a frozen header without records', () => {
    const header = Object.freeze({ text: 'My Log', adif_ver: '3.1.4' });
    expect(AdifFormatter.formatAdi({ header })).toEqual(
      'My Log\n<adif_ver:5>3.1.4\n<eoh>\n',
    );
  });

  it('can format degenerate examples', () => {
    expect(AdifFormatter.formatAdi({})).toEqual('');
    expect(AdifFormatter.formatAdi({ records: [] })).toEqual('');
    const header = { text: '' };
    expect(AdifFormatter.formatAdi({ header })).toEqual('<eoh>\n');
    expect(header).toStrictEqual({ text: '' });
  });

  it('can round-trip the ADI sample from the ADIF spec', () => {
    const jsonContent = fs.readFileSync('test/data/spec-sample.json', {
      encoding: 'utf8',
    });
    const adiContent = fs.readFileSync('test/data/spec-sample.out.adi', {
      encoding: 'ascii',
    });
    const sample = JSON.parse(jsonContent);
    expect(AdifFormatter.formatAdi(sample)).toEqual(adiContent);
    expect(AdifFormatter.formatAdi(sample)).toEqual(adiContent);
  });

  it('can round-trip JSON from QRZ.com', () => {
    const jsonContent = fs.readFileSync('test/data/qrz.json', {
      encoding: 'utf8',
    });
    const adiContent = fs.readFileSync('test/data/qrz.out.adi', {
      encoding: 'ascii',
    });
    expect(AdifFormatter.formatAdi(JSON.parse(jsonContent))).toEqual(
      adiContent,
    );
  });

  it('can round-trip JSON from WSJT-X', () => {
    const jsonContent = fs.readFileSync('test/data/wsjtx.json', {
      encoding: 'utf8',
    });
    const adiContent = fs.readFileSync('test/data/wsjtx.out.adi', {
      encoding: 'ascii',
    });
    expect(AdifFormatter.formatAdi(JSON.parse(jsonContent))).toEqual(
      adiContent,
    );
  });

  it('can round-trip JSON from JS8Call', () => {
    const jsonContent = fs.readFileSync('test/data/js8call.json', {
      encoding: 'utf8',
    });
    const adiContent = fs.readFileSync('test/data/js8call.out.adi', {
      encoding: 'ascii',
    });
    expect(AdifFormatter.formatAdi(JSON.parse(jsonContent))).toEqual(
      adiContent,
    );
  });
});
