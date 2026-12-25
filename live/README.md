# Radha Kalyanam Live

Live relay, updates, programme and photos for the 33rd Radha Kalyanam, Thiruvanaikoil, 9 and 10 January 2027.
Live app: https://aakarshini-v.github.io/radhakalyanam/live/
Sample version: https://aakarshini-v.github.io/radhakalyanam/live/?preview

The app is on GitHub Pages. The content is in a Google Sheet. Photos go to a Google Drive folder.

## Set up (about 20 minutes)

### A. The Google Sheet
Use a personal Gmail account. Some office accounts block public sharing.

1. Create a new Google Sheet and name it "Radha Kalyanam Live".
2. Open **Extensions > Apps Script**. Delete what is there, paste all of `Code.gs`, and save.
3. Go back to the sheet and reload it. A **Radha Kalyanam** menu appears.
4. Choose **1. Set up this sheet**. Google asks for permission: it is your own script, so choose Advanced, then continue. If the setup does not start after that, choose it again.
5. Choose **2. Set organiser passcode** and enter at least 8 characters.
6. In Apps Script, choose **Deploy > New deployment > Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
7. Copy the web app link. It ends in `/exec`.

### B. Connect the app
1. On GitHub, open `live/index.html` in this repository and choose the pencil (Edit).
2. Find `const API_URL = "";` near the top, paste the link between the quotes, and commit to `main`.
3. The live app picks it up in a few minutes.

### C. Fill in the sheet
- **Programme**: Day (1 or 2), Time, Title, Note. Leave Status empty; the app fills it. Add Title Tamil and Note Tamil for the Tamil version.
- **Unchavruthi**: Date, Time, Place, Note, and the Tamil columns. For a general message, use unchavruthi and unchavruthiTa in Settings.
- **Settings**: venue, mapLink, contact, signupLink (leave empty to use the current nivedhyam page), notes, and venueTa and notesTa for Tamil. Empty ones stay hidden.
- If only one language is filled in, both versions show that one.

Everything on the app is public to anyone with the link, including the contact number and photos.

## On the day
Open the app, then **Visit > Organiser sign in**. From your phone you can:
- post an update, with or without a photo
- mark what is happening now
- paste the YouTube link and show or hide the relay
- add photos to the gallery, or remove a photo or update

Devotees see changes within about a minute, without reloading.

## If you change Code.gs later
Choose **Deploy > Manage deployments > Edit > New version**. This keeps the same link. A "New deployment" makes a different link.
