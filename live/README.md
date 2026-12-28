# Radha Kalyanam Live

App for the 33rd Radha Kalyanam, Thiruvanaikoil, 9 and 10 January 2027.
Live app: https://aakarshini-v.github.io/radhakalyanam/
Sample version: https://aakarshini-v.github.io/radhakalyanam/live/?preview

There is no sign-in, and the only thing visitors can add is their name under Activities.
The script and its set-up steps are in the nivedhyam repository: https://github.com/aakarshini-v/radha-kalyanam-nivedhyam (`apps-script/Code.gs`).

## Organisers type in the Google Sheet (the "Nivedhyam Repsonses" sheet)
- **Updates**: Time, Text, Text Tamil. Newest at the bottom.
- **Programme**: Day (1 or 2), Time, Title, Note. Put `now` in Status for what is going on, and `done` for what is over.
- **App settings**: paste the YouTube link in relayLink and put `yes` in relayOn to show the relay.
- **Unchavruthi**: Date, Time, Place. **Unchavruthi Saman**: Item, Quantity, and `yes` in Ready.
- **Activities**: Activity, Activity Tamil, When, People needed (leave empty for no limit). People add their names in the app and they appear under Volunteers, separated by commas. To remove someone, delete the name there.
- **Gallery**: to add a photo, paste its Google Drive link under File (share the photo as "Anyone with the link"). For a video, also put `video` under Type. Delete a row to remove it. These appear in the Radha Kalyanam folder.
- **Radha Kalyanam Accounts** and **Unchavruthi Accounts**: private to people the sheet is shared with; the app does not link to them. Accounts shown in the app are in `live/index.html`.

The app picks up sheet changes within about a minute. When a new version of the app is published, pages that are already open refresh themselves within a few minutes. The other photos and videos are in `live/photos/` and `live/videos/`, listed in `FOLDERS` in `live/index.html`.
