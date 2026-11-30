# SSA EFW2, tax year 2026: layout as read

Source: SSA Publication No. 42-007, "Specifications for Filing Forms W-2 Electronically (EFW2), Tax Year 2026", dated 11/12/2026, 127 pages.
URL: https://www.ssa.gov/employer/efw/26efw2.pdf
Read in the browser on 2026-11-30 (pdf.js text layer). Positions are 1-based, each record is 512 bytes.

## What's new for TY2026 (page ii)
- RE: new field Employer Signature PIN (319-328).
- RW: Box 14b Treasury Tipped Occupation Code(s): primary 490-492, secondary 493-495.
- RO and RU: Codes A and B split into separate money fields. The combined field (RO 23-33) is valid only through TY2025.
- RO and RU: money fields added for existing codes J, K, L, P.
- RO and RU: new codes TA (Trump account, s.128), TP (cash tips reported to the employer), TT (qualified overtime).
- SS wage base 184,500.

## RA (Submitter) pages 25+ (pdf p33-39)
1/2 RA | 3/9 Submitter EIN | 12/8 BSO User ID | 20/4 Software Vendor Code | 24/5 blank | 29/1 Resub Indicator | 30/6 Resub WFID | 36/2 Software Code | 38/57 Company Name | 95/22 Location Address | 117/22 Delivery Address | 139/22 City | 161/2 State | 163/5 ZIP | 168/4 ZIP ext | 172/5 blank | 177/23 Foreign State/Province | 200/15 Foreign Postal | 215/2 Country | 217/57 Submitter Name | 274/22 Location | 296/22 Delivery | 318/22 City | 340/2 State | 342/5 ZIP | 347/4 ZIP ext | 351/5 blank | 356/23 Foreign State | 379/15 Foreign Postal | 394/2 Country | 396/27 Contact Name | 423/15 Contact Phone | 438/5 Phone Ext | 443/3 blank | 446/40 Contact Email | 486/3 blank | 489/10 Contact Fax | 499/1 blank | 500/1 Preparer Code | 501/12 blank

## RE (Employer) (pdf p40-49)
1/2 RE | 3/4 Tax Year | 7/1 Agent Indicator | 8/9 Employer EIN | 17/9 Agent for EIN | 26/1 Terminating Business | 27/4 Establishment Number | 31/9 Other EIN | 40/57 Employer Name | 97/22 Location | 119/22 Delivery | 141/22 City | 163/2 State | 165/5 ZIP | 170/4 ZIP ext | 174/1 Kind of Employer | 175/4 blank | 179/23 Foreign State | 202/15 Foreign Postal | 217/2 Country | 219/1 Employment Code | 220/1 Tax Jurisdiction | 221/1 Third-Party Sick Pay | 222/27 Contact Name | 249/15 Contact Phone | 264/5 Phone Ext | 269/10 Contact Fax | 279/40 Contact Email | 319/10 Employer Signature PIN | 329/184 blank

## RW (Employee) (pdf p50-59)
1/2 RW | 3/9 SSN | 12/15 First | 27/15 Middle | 42/20 Last | 62/4 Suffix | 66/22 Location | 88/22 Delivery | 110/22 City | 132/2 State | 134/5 ZIP | 139/4 ZIP ext | 143/5 blank | 148/23 Foreign State | 171/15 Foreign Postal | 186/2 Country |
188/11 Box1 | 199/11 Box2 | 210/11 Box3 | 221/11 Box4 | 232/11 Box5 | 243/11 Box6 | 254/11 Box7 SS tips | 265/11 blank | 276/11 Box10 dependent care | 287/11 D | 298/11 E | 309/11 F | 320/11 G | 331/11 H | 342/11 blank | 353/11 Box11 457 | 364/11 W | 375/11 Box11 non-457 | 386/11 Q | 397/11 blank | 408/11 C | 419/11 V | 430/11 Y | 441/11 AA | 452/11 BB | 463/11 DD | 474/11 FF | 485/1 blank | 486/1 Statutory Employee | 487/1 blank | 488/1 Retirement Plan | 489/1 Third-Party Sick Pay | 490/3 Primary Tipped Occupation Code | 493/3 Secondary Tipped Occupation Code | 496/17 blank
Tipped occupation codes: 3-digit numeric. Primary required when TP present. Secondary only when there are multiple codes.

## RO (Employee Optional) (pdf p60-66)
1/2 RO | 3/9 blank | 12/11 Box8 allocated tips | 23/11 A+B combined (TY1978-2025 only) | 34/11 R | 45/11 S | 56/11 T | 67/11 M | 78/11 N | 89/11 Z | 100/11 blank | 111/11 EE | 122/11 GG | 133/11 HH | 144/11 II | 155/11 A | 166/11 B | 177/11 J | 188/11 K | 199/11 L | 210/11 P | 221/11 TA | 232/11 TP | 243/11 TT | 254/21 blank | 275-374 Puerto Rico / territories | 385/128 blank

## RT (Total) (pdf p71-77)
1/2 RT | 3/7 number of RW | 10/15 Box1 | 25/15 Box2 | 40/15 Box3 | 55/15 Box4 | 70/15 Box5 | 85/15 Box6 | 100/15 Box7 | 115/15 blank | 130/15 Box10 | 145 D | 160 E | 175 F | 190 G | 205 H | 220 blank | 235 457 | 250 W | 265 non-457 | 280 Q | 295 DD | 310 C | 325 third-party sick pay income tax withheld | 340 V | 355 Y | 370 AA | 385 BB | 400 FF | 415/98 blank

## RU (Total Optional) (pdf p78-85)
1/2 RU | 3/7 number of RO | 10 Box8 | 25 A+B combined (through TY2025) | 40 R | 55 S | 70 T | 85 M | 100 N | 115 Z | 130 blank | 145 EE | 160 GG | 175 HH | 190 II | 205 A | 220 B | 235 J | 250 K | 265 L | 280 P | 295 TA | 310 TP | 325 TT | 340 blank | 355-489 Puerto Rico / territories | 490/23 blank  (all money fields 15)

## RF (Final)
1/2 RF | 3/5 blank | 8/9 number of RW on the whole file | 17/496 blank

## General rules (section 3-4)
- ASCII-1 for BSO. Each record is 512 characters followed by CR/LF.
- Alpha/numeric: left justify, blank fill. "Blank" fields are blanks, not zeros.
- Money: digits only, no punctuation, no sign, cents with an assumed decimal ($59.60 = 00000005960), no rounding, right justify zero fill. Unused money fields are zeros, not blanks.
- Order: RA, then per employer RE, RW (+ its RO immediately after), RT, RU, then RF.
- RO only when it has something other than blanks and zeros in 3-512. RU required if any RO was written; not written if all zeros.
- RS / RV optional: SSA and IRS do not read them.
- Tax Jurisdiction Code (RE 220) blank = W-2. Wages and FIT then go in RW 188/199 and RT 10/25.
- RA: Submitter EIN numeric, may not begin 07,08,09,17,18,19,28,29,49,69,70,78,79,89. BSO User ID 8 chars required. Software Vendor Code only for code 99. Software Code 98 in-house / 99 off-the-shelf. Contact name, phone (digits only), email required. Preparer code A/L/S/P/O.
- RE: Tax year CCYY. Agent Indicator blank unless 1/2/3. Terminating business 0/1. Kind of Employer F/S/T/Y/N required. Employment Code A/H/M/Q/X/F/R required. Employer contact phone digits only.
- Employer Signature PIN: "S-XXXXXX-Y" (Y = Luhn check digit) or blanks.
- RW: SSN numeric, may not begin with 666 or 9, zeros if none. First and last name required, as on the SS card. Suffix alphabetic.
