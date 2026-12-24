# Project report sources

The reviewed [Word report](Student%20Performance%20Report.docx) and [PDF](../website/report.pdf) are ready to use. Page 6 covers the Rattle workflow. The report describes the reference experiment, and the [website guide](../README.txt) covers the additional class upload feature.

## Rebuild an editable copy and PDF

From the repository root, use Python 3.10 or later with the following commands.

~~~sh
python -m pip install python-docx reportlab
python docs/build_doc.py
python docs/build_pdf.py
~~~

The scripts write new files under `docs/generated/` and preserve the reviewed copies. The Word generator creates native footnotes. The PDF generator uses the Windows Calibri and Georgia fonts, regular and bold. Set `REPORT_FONTS` to a folder containing calibri.ttf, calibrib.ttf, georgia.ttf and georgiab.ttf on other systems.

The shared `content.py` file reads the reference metrics and the prepared Mathematics CSV. The narrative describes those fixed results. If you change the models or data, check the narrative, tables and pagination before replacing the reviewed files. Run `python package.py` to refresh the embedded downloads after updating website/report.pdf.
