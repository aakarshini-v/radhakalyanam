# Radha Kalyanam Live

App for the 33rd Radha Kalyanam, Thiruvanaikoil, 9 and 10 January 2027.
Live app: https://aakarshini-v.github.io/radhakalyanam/
Sample version: https://aakarshini-v.github.io/radhakalyanam/live/?preview

There is no sign-in. Anyone can open the app and add photos and videos (up to 30 MB each) to the gallery.
The script and its set-up steps are in the nivedhyam repository: https://github.com/aakarshini-v/radha-kalyanam-nivedhyam (`apps-script/Code.gs`).

## Organisers type in the Google Sheet (the "Nivedhyam Repsonses" sheet)
- **Updates**: Time, Text, Text Tamil. Newest at the bottom.
- **Programme**: Day (1 or 2), Time, Title, Note. Put `now` in Status for what is going on, and `done` for what is over.
- **App settings**: paste the YouTube link in relayLink and put `yes` in relayOn to show the relay.
- **Unchavruthi**: Date, Time, Place. **Unchavruthi Saman**: Item, Quantity, and `yes` in Ready.
- **Gallery**: delete a row to remove that photo or video. The file itself stays in the "Radha Kalyanam photos" folder in Drive until you delete it there.
- **Radha Kalyanam Accounts** and **Unchavruthi Accounts**: only people the sheet is shared with can open them. The app shows the link only while the sheet's sharing is **Restricted**.

The app picks up changes within about a minute. The first photos are in `live/photos/`.
