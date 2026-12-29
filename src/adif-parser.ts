import { SimpleAdif } from './simple-adif';

/**
 * A class for parsing ADIF data into usable data structures.
 */
export class AdifParser {
  /**
   * Parse the given ADIF data string into an object.
   */
  static parseAdi(adi: string): SimpleAdif {
    return new AdifParser(adi).parseTopLevel();
  }

  private cursor = 0;

  private constructor(private readonly adi: string) {}

  private parseTopLevel(): SimpleAdif {
    const parsed: SimpleAdif = {};
    if (this.adi.length === 0) {
      return parsed;
    }

    // Header
    if (this.hasHeader()) {
      const header: { [field: string]: string } = {};
      header['text'] = this.parseHeaderText();
      while (this.cursor < this.adi.length) {
        const endOfHeader = this.parseTagValue(header);
        if (endOfHeader) {
          break;
        }
      }
      parsed.header = header;
    }

    // QSO Records
    const records = new Array<{ [field: string]: string }>();
    while (this.cursor < this.adi.length) {
      const record = this.parseRecord();
      if (Object.keys(record).length > 0) {
        records.push(record);
      }
    }
    if (records.length > 0) {
      parsed.records = records;
    }
    return parsed;
  }

  private hasHeader(): boolean {
    if (this.adi[0] !== '<') {
      return true;
    }

    const lowercaseAdi = this.adi.toLowerCase();
    const endOfHeaderIndex = lowercaseAdi.indexOf('<eoh>');
    if (endOfHeaderIndex === -1) {
      return false;
    }

    const endOfRecordIndex = lowercaseAdi.indexOf('<eor>');
    return endOfRecordIndex === -1 || endOfHeaderIndex < endOfRecordIndex;
  }

  private parseHeaderText(): string {
    const startTag = this.adi.indexOf('<', this.cursor);
    this.cursor = startTag;
    return this.adi.substring(0, startTag).trim();
  }

  private parseRecord(): { [field: string]: string } {
    const record: { [field: string]: string } = {};
    while (this.cursor < this.adi.length) {
      const endOfRecord = this.parseTagValue(record);
      if (endOfRecord) {
        break;
      }
    }
    return record;
  }

  private parseTagValue(record: { [p: string]: string }): boolean {
    const startTag = this.adi.indexOf('<', this.cursor);
    if (startTag === -1) {
      this.cursor = this.adi.length;
      return true;
    }
    const endTag = this.adi.indexOf('>', startTag);
    if (endTag === -1) {
      // The data ends in the middle of a tag
      this.cursor = this.adi.length;
      return true;
    }
    const tagParts = this.adi.substring(startTag + 1, endTag).split(':');
    if (
      tagParts[0].toLowerCase() === 'eor' ||
      tagParts[0].toLowerCase() === 'eoh'
    ) {
      this.cursor = endTag + 1;
      return true;
    } else if (tagParts.length < 2) {
      if (this.adi.substring(startTag + 1, endTag) === 'APP_LoTW_EOF') {
        this.cursor = endTag + 1;
        return true;
      }

      throw new Error(
        'Encountered field tag without enough parts near char ' +
          startTag +
          ': ' +
          this.adi.substring(startTag + 1, startTag + 80) +
          '\n',
      );
    }
    const fieldName = tagParts[0].toLowerCase();
    // Negative and non-numeric widths read as zero, so the cursor always moves forward
    const width = Math.max(+tagParts[1] || 0, 0);
    record[fieldName] = this.adi.substr(endTag + 1, width);
    this.cursor = endTag + 1 + width;
    return false;
  }
}

export { SimpleAdif } from './simple-adif';
export { AdifFormatter } from './adif-formatter';
