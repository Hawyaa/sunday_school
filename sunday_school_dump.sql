-- MySQL dump 10.13  Distrib 5.7.24, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: sunday_school
-- ------------------------------------------------------
-- Server version	5.7.24

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `sunday_school`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `sunday_school` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;

USE `sunday_school`;

--
-- Table structure for table `admins`
--

DROP TABLE IF EXISTS `admins`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admins` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `passwordHash` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('SUPER_ADMIN','ADMIN','EDITOR') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ADMIN',
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `lastLoginAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `assignedClasses` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `canTakeAttendance` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `admins_email_key` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admins`
--

LOCK TABLES `admins` WRITE;
/*!40000 ALTER TABLE `admins` DISABLE KEYS */;
INSERT INTO `admins` VALUES ('87a2fcc2-e681-4859-9730-dbf3e7a78531','teacher@abunemedia.org','$2b$12$pqUgG6N6Uw8.H3A6tPbDPOpN9FWKjVLaohKaZ8bw3XGCNAOlDo56K','Kidist Mengistu','EDITOR',1,'2026-11-29 11:07:03.811','2026-11-18 13:51:07.739','2026-11-29 11:07:03.813','Grade 3, Grade 7',1),('9f49ea7a-23f5-46a9-8fee-ca317788e4bc','admin@abunemedia.org','$2b$12$gA9nfI2S/AKEZXxFVcIfzOy0j12fdOcuoj0J2gDUiFwYuFosR9/vm','System Administrator','ADMIN',1,'2026-12-14 13:26:43.204','2026-10-20 20:41:33.211','2026-12-14 13:26:43.206','Grade 3, Grade 7, Mezmur A',1),('b681c830-7b01-456e-9394-4a8eecb9caaa','superadmin@abunemedia.org','$2b$12$YCjWWdMsx4kVc1UxkZlO/.L7mZvMzmy8MQqQkrIk0p5yq4WBEMiYa','Super Administrator','SUPER_ADMIN',1,'2026-12-14 13:31:54.277','2026-11-18 13:51:06.076','2026-12-14 13:31:54.280','All Divisions & Classes',1);
/*!40000 ALTER TABLE `admins` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `announcements`
--

DROP TABLE IF EXISTS `announcements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `announcements` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `summary` text COLLATE utf8mb4_unicode_ci,
  `category` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'General',
  `imageUrl` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `isPinned` tinyint(1) NOT NULL DEFAULT '0',
  `isPublished` tinyint(1) NOT NULL DEFAULT '0',
  `publishedAt` datetime(3) DEFAULT NULL,
  `expiresAt` datetime(3) DEFAULT NULL,
  `isArchived` tinyint(1) NOT NULL DEFAULT '0',
  `createdById` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `announcements_isPublished_isArchived_publishedAt_expiresAt_idx` (`isPublished`,`isArchived`,`publishedAt`,`expiresAt`),
  KEY `announcements_isPinned_idx` (`isPinned`),
  KEY `announcements_createdById_fkey` (`createdById`),
  CONSTRAINT `announcements_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `admins` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `announcements`
--

LOCK TABLES `announcements` WRITE;
/*!40000 ALTER TABLE `announcements` DISABLE KEYS */;
INSERT INTO `announcements` VALUES ('230eacdc-1c7c-4b02-8565-e31139324c67','Community Charity and Humanitarian Outreach','የበጎ አድራጎትና የማኅበራዊ አገልግሎት ክፍል ያዘጋጀው የበዓል መረዳጃ ፕሮግራም።\n\nየተቸገሩ ወገኖቻችንን ለመርዳት የሚደረገውን የልብስና የምግብ ድጋፍ ማሰባሰብ በቤተክርስቲያናችን ቅጥር ግቢ በመካሄድ ላይ ይገኛል። ምእመናን የበረከቱ ተካፋይ እንድትሆኑ በታላቅ ክርስቲያናዊ አክብሮት እንጋብዛለን።','Join our welfare ministry in providing food, clothing, and support to families in need.','Community','/images/gallery/gallery-community-1.jpg',0,1,'2026-11-09 12:32:01.559',NULL,0,'9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-11-17 12:32:01.577','2026-11-17 12:32:01.577'),('3ac75359-6eca-4b6b-8049-95b12df9a90c','Saint Yared Sacred Music and Hymnody Seminar','የቅዱስ ያሬድ ዜማና የዝማሬ ጥናት ሴሚናር።\n\nየመዘምራን ክፍል አባላት የድምፅና የዜማ ጥበብ ክህሎታቸውን የሚያዳብሩበት ሳምንታዊ ሥልጠና ዘወትር ቅዳሜ ከቀኑ 9:00 ጀምሮ ይሰጣል።','Special vocal training and hymnody study for all registered church choir members.','Topics','/images/gallery/gallery-celebration-1.jpg',0,1,'2026-11-06 12:32:01.559',NULL,0,'9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-11-17 12:32:01.583','2026-11-17 12:32:01.583'),('510eec72-ec67-4175-9559-33800dbf0983','Feast of the Holy Cross Preparation & Sacred Liturgy','የመስቀል ደመራ በዓል አከባበርና መንፈሳዊ ዝግጅት አስመልክቶ ለተማሪዎችና ለምእመናን የተላለፈ ማስታወቂያ።\n\nሁሉንም የሰንበት ትምህርት ቤት ተማሪዎች፣ መዘምራንና ወጣቶች በበዓለ መስቀል ዋዜማ በሚካሄደው ልዩ የዝማሬና የስብከተ ወንጌል ጉባኤ ላይ በሰዓቱ እንድትገኙ እናሳስባለን።\n\nየመርሐ ግብሩ ሰዓት፦ ከቀኑ 8:00 ጀምሮ\nቦታ፦ በደብረ ዲዮስቆሮስ ቤተክርስቲያን ዋና አዳራሽ','Annual liturgical arrangements, deacon schedule, and choir preparations for the upcoming feast.','Culture','/images/announcement-1.jpg',1,1,'2026-11-15 12:32:01.559',NULL,0,'9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-11-17 12:32:01.564','2026-11-17 12:32:01.564'),('550fab70-437c-4f2c-b1a8-0dc641063c69','Spiritual Fellowship and Youth Leadership Conference','የወጣቶች መንፈሳዊ ሕብረትና የአመራር ክህሎት አውደ-ጥናት።\n\nወጣቶች በእምነት ጸንተው እንዲኖሩና ለማኅበረሰባቸው የበኩላቸውን አስተዋፅዖ እንዲያበረክቱ የሚያግዝ ልዩ የውይይት መድረክ ይካሄዳል።','Engaging discussions on Christian ethics, digital evangelism, and community building.','Conference','/images/events/featured.jpg',0,1,'2026-11-03 12:32:01.559',NULL,0,'9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-11-17 12:32:01.676','2026-11-17 12:32:01.676'),('e8be955c-e800-4a96-8acf-1213c1bb50b6','New Sunday School Youth Registration and Orientation','ለአዲሱ የትምህርት ዘመን የሰንበት ትምህርት ቤት ምዝገባ ተጀምሯል።\n\nበሕፃናት፣ በማዕከላውያንና በወጣቶች ክፍሎች ለመመዝገብ የምትፈልጉ አዳዲስ ተማሪዎች በድረ-ገጻችን የምዝገባ ቅጽ (/register) በመሙላት ወይም በቢሮ በአካል በመቅረብ መመዝገብ ትችላላችሁ።\n\nየምዝገባ ጊዜ፦ እስከ ጥቅምት 30 ቀን ድረስ\nለበለጠ መረጃ፦ በስልክ ቁጥር +251 911 123 456 ያነጋግሩን።','Registration is now open for new students across Children, Intermediate, and Youth divisions.','Education','/images/announcement-2.jpg',1,1,'2026-11-12 12:32:01.559',NULL,0,'9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-11-17 12:32:01.573','2026-11-17 12:32:01.573'),('ec3999b0-2c9f-43e3-92b5-934f76902948','Parish Renewal and Church Sanctuary Expansion Milestone','የቤተ መቅደስ እድሳትና የማስፋፊያ ሥራ የደረሰበት ደረጃ ሪፖርት።\n\nየምእመናን ተሳትፎና ድጋፍ ተጠናክሮ እንዲቀጥል ጥሪ እያቀረብን የተከናወኑ ተግባራትን በዝርዝር እናሳውቃለን።','Progress report on the restoration work of the main sanctuary and compound development.','Business','/images/about-church.jpg',0,1,'2026-10-30 12:32:01.559',NULL,0,'9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-11-17 12:32:01.680','2026-11-17 12:32:01.680');
/*!40000 ALTER TABLE `announcements` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `attendance_audit_logs`
--

DROP TABLE IF EXISTS `attendance_audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `attendance_audit_logs` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sessionId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `recordId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `memberId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `previousStatus` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `newStatus` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `changedById` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reason` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `timestamp` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `attendance_audit_logs_sessionId_idx` (`sessionId`),
  KEY `attendance_audit_logs_memberId_idx` (`memberId`),
  KEY `attendance_audit_logs_changedById_idx` (`changedById`),
  CONSTRAINT `attendance_audit_logs_changedById_fkey` FOREIGN KEY (`changedById`) REFERENCES `admins` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `attendance_audit_logs_memberId_fkey` FOREIGN KEY (`memberId`) REFERENCES `member_registrations` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `attendance_audit_logs_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `attendance_sessions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attendance_audit_logs`
--

LOCK TABLES `attendance_audit_logs` WRITE;
/*!40000 ALTER TABLE `attendance_audit_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `attendance_audit_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `attendance_records`
--

DROP TABLE IF EXISTS `attendance_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `attendance_records` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sessionId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `memberId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `remarks` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `recordedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `attendance_records_sessionId_memberId_key` (`sessionId`,`memberId`),
  KEY `attendance_records_memberId_status_idx` (`memberId`,`status`),
  CONSTRAINT `attendance_records_memberId_fkey` FOREIGN KEY (`memberId`) REFERENCES `member_registrations` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `attendance_records_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `attendance_sessions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attendance_records`
--

LOCK TABLES `attendance_records` WRITE;
/*!40000 ALTER TABLE `attendance_records` DISABLE KEYS */;
INSERT INTO `attendance_records` VALUES ('2ae3e90b-13b6-4ec1-a0d8-32a9b5ec00da','8c4a2875-c78e-4c4c-a84f-68acbc7467e1','ce8e90c2-2d9e-4594-8698-8ed7ac1ea94d','LATE','Arrived at 8:15 AM','2026-11-17 12:32:02.428'),('2bb5bc97-8630-4567-923c-d5eeb32a44cc','d2a11c88-9fbb-40e5-802a-e1ed355a002b','ce8e90c2-2d9e-4594-8698-8ed7ac1ea94d','PRESENT',NULL,'2026-11-17 12:32:02.383'),('3bcfb8ba-6f1b-4491-891d-dbfe3620f74a','54602485-2d63-42ef-81f2-5abe832ff3a0','ce8e90c2-2d9e-4594-8698-8ed7ac1ea94d','PRESENT','On time','2026-11-17 12:32:02.372');
/*!40000 ALTER TABLE `attendance_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `attendance_sessions`
--

DROP TABLE IF EXISTS `attendance_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `attendance_sessions` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `date` datetime(3) NOT NULL,
  `sessionType` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `className` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `academicYear` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT '2026/2027',
  `recordedById` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'FINALIZED',
  `notes` text COLLATE utf8mb4_unicode_ci,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `attendance_sessions_date_className_idx` (`date`,`className`),
  KEY `attendance_sessions_recordedById_idx` (`recordedById`),
  CONSTRAINT `attendance_sessions_recordedById_fkey` FOREIGN KEY (`recordedById`) REFERENCES `admins` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attendance_sessions`
--

LOCK TABLES `attendance_sessions` WRITE;
/*!40000 ALTER TABLE `attendance_sessions` DISABLE KEYS */;
INSERT INTO `attendance_sessions` VALUES ('54602485-2d63-42ef-81f2-5abe832ff3a0','2026-10-25 00:00:00.000','Sunday School Regular','Grade 7','2026/2027','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','FINALIZED','Regular Sunday class roll call completed.','2026-11-17 12:32:02.365','2026-11-17 12:32:02.365'),('8c4a2875-c78e-4c4c-a84f-68acbc7467e1','2026-11-08 00:00:00.000','Sunday School Regular','Grade 7','2026/2027','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','FINALIZED','Midterm lesson review.','2026-11-17 12:32:02.386','2026-11-17 12:32:02.386'),('d2a11c88-9fbb-40e5-802a-e1ed355a002b','2026-11-01 00:00:00.000','Sunday School Regular','Grade 7','2026/2027','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','FINALIZED','Feast day fellowship.','2026-11-17 12:32:02.380','2026-11-17 12:32:02.380');
/*!40000 ALTER TABLE `attendance_sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `contact_messages`
--

DROP TABLE IF EXISTS `contact_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `contact_messages` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `fullName` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `contactInfo` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `topic` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'General question',
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `isRead` tinyint(1) NOT NULL DEFAULT '0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `contact_messages_isRead_createdAt_idx` (`isRead`,`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `contact_messages`
--

LOCK TABLES `contact_messages` WRITE;
/*!40000 ALTER TABLE `contact_messages` DISABLE KEYS */;
INSERT INTO `contact_messages` VALUES ('2a8ffbe6-8c27-4776-914a-8ba32aa6f591','Hawi Alemu','hawi4936@gmail.com','Mezmur','i want mezmur',1,'2026-12-10 13:19:53.399','2026-12-10 13:20:09.967'),('9fe3cc40-12b8-43cc-89d0-d573ed03a9c5','ggg','ggg@gmail.com','Teachings','jshb ;iawfih hswddc swhdtswtdw gsgwudwugdw dhswdswbww\ndihdbwhdhwo\nocswncp\nljnckjcbss\njnconjsw\njcsljnsec',1,'2026-12-10 13:20:59.850','2026-12-10 13:22:15.780');
/*!40000 ALTER TABLE `contact_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `events`
--

DROP TABLE IF EXISTS `events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `events` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `location` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `startDate` datetime(3) NOT NULL,
  `endDate` datetime(3) DEFAULT NULL,
  `isPublished` tinyint(1) NOT NULL DEFAULT '0',
  `imageUrl` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `category` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'General',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `events_isPublished_startDate_idx` (`isPublished`,`startDate`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `events`
--

LOCK TABLES `events` WRITE;
/*!40000 ALTER TABLE `events` DISABLE KEYS */;
INSERT INTO `events` VALUES ('2551ead4-6fa7-491b-8c4a-c71692cdcc1e','Spiritual Guidance & Confession Weekend','Pastoral counseling, spiritual consultation, and prayers with church elders and fathers.','Counseling Office & Chapel','2026-12-01 12:32:01.691','2026-12-01 17:32:01.691',1,'/images/gallery/gallery-worship-1.jpg','Spiritual','2026-11-17 12:32:01.702','2026-11-17 12:32:01.702'),('73d09915-23ff-4005-9d13-a4fa07254186','Feast of the Holy Cross (Meskel Celebration)','Parish gathering, bonfire lighting ceremony, choral presentations, and spiritual liturgy.','Debre Dioskoros Sanctuary Grounds, Addis Ababa','2026-11-20 12:32:01.691','2026-11-20 16:32:01.691',1,'/images/events/hero.jpg','Celebration','2026-11-17 12:32:01.692','2026-11-17 12:32:01.692'),('85932f04-03ba-4101-b639-09f82f7a161b','Bible Study & Catechism Teaching','In-depth scripture reflection on Church Dogma and Patristic teachings.','Sunday School Lecture Hall','2026-11-27 12:32:01.691','2026-11-27 14:32:01.691',1,'/images/teaching.jpg','Teaching','2026-11-17 12:32:01.699','2026-11-17 12:32:01.699'),('b19c2f69-93cf-41ed-b40a-4cc03caff472','Sunday School Term Celebration & Student Awards','End-of-term student hymn performances, certificates distribution, and community luncheon.','Parish Cultural Hall','2026-12-08 12:32:01.691','2026-12-08 16:32:01.691',1,'/images/gallery/gallery-youth-1.jpg','Sunday School','2026-11-17 12:32:01.707','2026-11-17 12:32:01.707'),('fb7d6e84-7961-4b85-8e6c-9e1b0b3fd492','Youth Fellowship & Spiritual Seminar','An inspiring interactive gathering for youth exploring living faith and biblical values.','Main Auditorium, Hall 1','2026-11-24 12:32:01.691','2026-11-24 15:32:01.691',1,'/images/events/event-1.jpg','Youth','2026-11-17 12:32:01.696','2026-11-17 12:32:01.696');
/*!40000 ALTER TABLE `events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gallery_albums`
--

DROP TABLE IF EXISTS `gallery_albums`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `gallery_albums` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `coverImageUrl` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `eventDate` datetime(3) DEFAULT NULL,
  `isPublished` tinyint(1) NOT NULL DEFAULT '0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `gallery_albums_isPublished_idx` (`isPublished`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gallery_albums`
--

LOCK TABLES `gallery_albums` WRITE;
/*!40000 ALTER TABLE `gallery_albums` DISABLE KEYS */;
INSERT INTO `gallery_albums` VALUES ('91bec996-e31c-45df-b8c2-140d1910bd3a','Sunday School Youth Fellowship','Students engaged in scripture study, hymn practices, and service.','/images/gallery/gallery-youth-1.jpg','2026-01-20 00:00:00.000',1,'2026-11-17 12:32:01.920','2026-11-17 12:32:01.920'),('aa6b0210-7eb9-4f28-88c5-8cd794a1d076','Sacred Worship & Liturgy','Venerated moments during the Divine Liturgy and Eucharistic service.','/images/gallery/gallery-worship-1.jpg','2026-03-15 00:00:00.000',1,'2026-11-17 12:32:01.856','2026-11-17 12:32:01.856'),('ab22d0a4-9558-441b-a9c9-58166f1ede1d','Feast Day Celebrations','Parish processions and traditional liturgical umbrellas honoring our patron saint.','/images/gallery/gallery-celebration-1.jpg','2026-02-28 00:00:00.000',1,'2026-11-17 12:32:01.873','2026-11-17 12:32:01.873');
/*!40000 ALTER TABLE `gallery_albums` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gallery_photos`
--

DROP TABLE IF EXISTS `gallery_photos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `gallery_photos` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `albumId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `imageUrl` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `caption` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sortOrder` int(11) NOT NULL DEFAULT '0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `gallery_photos_albumId_sortOrder_idx` (`albumId`,`sortOrder`),
  CONSTRAINT `gallery_photos_albumId_fkey` FOREIGN KEY (`albumId`) REFERENCES `gallery_albums` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gallery_photos`
--

LOCK TABLES `gallery_photos` WRITE;
/*!40000 ALTER TABLE `gallery_photos` DISABLE KEYS */;
INSERT INTO `gallery_photos` VALUES ('1112fc58-fef4-4605-a353-63ec1f0df602','aa6b0210-7eb9-4f28-88c5-8cd794a1d076','Altar Service & Divine Liturgy','/images/gallery/gallery-worship-2.jpg','የውስጠ መቅደስ ቅዳሴ አገልግሎት',2,'2026-11-17 12:32:01.868'),('160c68c3-06b2-4bad-9766-394c22fee353','ab22d0a4-9558-441b-a9c9-58166f1ede1d','Sanctuary Gathering & Chants','/images/gallery/gallery-celebration-2.jpg','የበዓለ ንግሥ ጉባኤና ዝማሬ',2,'2026-11-17 12:32:01.917'),('8cb56b03-0454-43c3-8de4-04e52f064757','91bec996-e31c-45df-b8c2-140d1910bd3a','Sunday School Students & Sacred Choir','/images/gallery/gallery-youth-1.jpg','የሰንበት ት/ቤት ተማሪዎችና መዘምራን ሕብረት',1,'2026-11-17 12:32:01.924'),('a35e823f-8344-40d6-b090-bc0b2ad7ee0a','91bec996-e31c-45df-b8c2-140d1910bd3a','Congregation Fellowship & Prayer','/images/gallery/gallery-community-1.jpg','የምእመናን የጋራ ጸሎትና መንፈሳዊ ጉባኤ',2,'2026-11-17 12:32:01.928'),('a6ba0717-ab74-4c72-b542-312fdab45826','ab22d0a4-9558-441b-a9c9-58166f1ede1d','Clergy Procession with Traditional Umbrellas','/images/gallery/gallery-celebration-1.jpg','የካህናትና የዲያቆናት የበዓል ሥነ-ሥርዓት',1,'2026-11-17 12:32:01.877'),('e9570add-1eb9-47c6-a4fc-78057e0597b5','aa6b0210-7eb9-4f28-88c5-8cd794a1d076','Holy Scripture & Sacred Cross Ceremony','/images/gallery/gallery-worship-1.jpg','ቅዱስ መጽሐፍና የክብር መስቀል ሥርዓት',1,'2026-11-17 12:32:01.860');
/*!40000 ALTER TABLE `gallery_photos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `member_registrations`
--

DROP TABLE IF EXISTS `member_registrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `member_registrations` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `registrationNumber` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `registrationType` enum('SHORT_TERM','LONG_TERM') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'LONG_TERM',
  `division` enum('CHILDREN','INTERMEDIATE','YOUTH') COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('PENDING','APPROVED','REJECTED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `fullName` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `christianName` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `gender` enum('MALE','FEMALE') COLLATE utf8mb4_unicode_ci NOT NULL,
  `age` int(11) NOT NULL,
  `dateOfBirth` datetime(3) DEFAULT NULL,
  `motherName` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phoneNumber` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `photoUrl` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `schoolOrOccupation` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `passwordHash` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `confessionFather` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `confessionChurch` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `confessionAddress` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `kebele` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `houseNumber` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `admissionDate` datetime(3) DEFAULT NULL,
  `formFilledDate` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `preferredDepartment` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `talentSkills` text COLLATE utf8mb4_unicode_ci,
  `emergencyContactName` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `emergencyRelationship` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `emergencyContactPhone` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `parentName` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `parentConsent` tinyint(1) NOT NULL DEFAULT '0',
  `parentSignatureDate` datetime(3) DEFAULT NULL,
  `youthCovenantAccepted` tinyint(1) NOT NULL DEFAULT '0',
  `youthSignatureDate` datetime(3) DEFAULT NULL,
  `approvedByName` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `approverRole` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `approvalDate` datetime(3) DEFAULT NULL,
  `chairmanName` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `chairmanApprovalDate` datetime(3) DEFAULT NULL,
  `adminNotes` text COLLATE utf8mb4_unicode_ci,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `assignedClass` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `groupType` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT 'Sunday School',
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `member_registrations_registrationNumber_key` (`registrationNumber`),
  KEY `member_registrations_status_division_registrationType_idx` (`status`,`division`,`registrationType`),
  KEY `member_registrations_registrationNumber_idx` (`registrationNumber`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `member_registrations`
--

LOCK TABLES `member_registrations` WRITE;
/*!40000 ALTER TABLE `member_registrations` DISABLE KEYS */;
INSERT INTO `member_registrations` VALUES ('01111168-41a9-4a8a-ac2d-ff534c6c4a2b','HMD-2026-0102','LONG_TERM','CHILDREN','APPROVED','Ruth Tadesse','ወለተ ጊዮርጊስ','FEMALE',9,NULL,'ብርቱካን ገብሬ','+251911000102',NULL,'Grade 3 Student','$2b$12$PRfS097/LDeK3mmurgLWKOKPWNBW2AlftCJcp4UzTBTbNFRWsFIp6','ቀሲስ ዘካርያስ','ደብረ ዲዮስቆሮስ',NULL,'Addis Ababa','03','118',NULL,'2026-11-17 12:32:02.298',NULL,NULL,'Tadesse Bekele','Father','+251922000102','Tadesse Bekele',1,NULL,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-17 12:32:02.298','Grade 3','Sunday School','2026-11-17 12:32:02.298'),('0cb20da8-41d3-4e7d-9d9d-9de561d78f04','HMD-2026-0107','SHORT_TERM','INTERMEDIATE','APPROVED','hhh','menbere','FEMALE',22,'2026-12-15 00:00:00.000',NULL,NULL,NULL,NULL,'$2b$12$5AbbAM/EWBHroJV9ruJ.KuRCYvVORkXoK2usKwmAuexzKvPHrfMm2','aba',NULL,NULL,'adama',NULL,NULL,NULL,'2026-12-10 13:00:13.169',NULL,NULL,'almaz',NULL,'0900357453','alemu',1,NULL,0,NULL,'Super Administrator','SUPER_ADMIN','2026-12-10 13:01:13.527',NULL,NULL,NULL,'2026-12-10 13:00:13.169',NULL,'Sunday School','2026-12-10 13:04:21.034'),('21763e9b-7b36-4e68-8df3-752ee72387fe','HMD-2026-0104','LONG_TERM','YOUTH','REJECTED','Yonas Berhanu','Gebre Michael','MALE',22,NULL,NULL,'+251911994996',NULL,NULL,'$2b$12$Mde9JjqBn/SnAt8MUVzab.mxVmea/qnnGqrYZbeEMQl7DVaabujRe','Abba Wolde Gabriel',NULL,NULL,'Bole Subcity, Woreda 03',NULL,NULL,NULL,'2026-11-18 14:10:58.214',NULL,NULL,'Abebe Berhanu','Father','+251911000999',NULL,0,NULL,1,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-18 14:10:58.214',NULL,'Sunday School','2026-12-10 13:06:18.790'),('866c000a-c5bb-43ee-902b-5d3187240b2a','HMD-2026-0103','LONG_TERM','YOUTH','APPROVED','Samuel Girma','ገብረ መስቀል','MALE',21,NULL,NULL,'+251911000103',NULL,'University Student','$2b$12$PRfS097/LDeK3mmurgLWKOKPWNBW2AlftCJcp4UzTBTbNFRWsFIp6','ቀሲስ ዮሐንስ','ደብረ ዲዮስቆሮስ',NULL,'Addis Ababa','08',NULL,NULL,'2026-11-17 12:32:02.303','መዝሙር',NULL,'Girma Alemayehu','Father','+251922000103',NULL,0,NULL,1,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-17 12:32:02.303','Mezmur A','Choir','2026-11-17 12:32:02.303'),('8bfa0a49-7b14-4535-9206-da79782c225a','HMD-2026-0106','SHORT_TERM','INTERMEDIATE','APPROVED','ha wa','welete','FEMALE',18,'2008-07-18 00:00:00.000','ha','+251900357453',NULL,'hjd','$2b$12$C0CfBUYAug2S2D5HKXHweuH2IGIqsv8WwxIGjCALdKIxLEwR6UfKu','dfi','ljw',NULL,'fkjebf','ljdn','453',NULL,'2026-11-18 15:08:06.555','mdfhew','hda','hff','hff','+251900357453','ge dj',1,NULL,0,NULL,'Super Administrator','SUPER_ADMIN','2026-11-18 15:09:53.037',NULL,NULL,NULL,'2026-11-18 15:08:06.555',NULL,'Sunday School','2026-11-18 15:09:53.039'),('a9b1e3c5-6519-4a54-92fb-92eae9a1633b','HMD-2026-0105','SHORT_TERM','CHILDREN','APPROVED','ha wi','welete','FEMALE',18,'2008-07-18 00:00:00.000','alamaz',' +251900357453',NULL,NULL,'$2b$12$hWAESAQ2BoxKvsNe21C.Le.dHPpywMe39qh/RyNhPr9QM8YzHXWpy','aba','maryam',NULL,'adama','04','453',NULL,'2026-11-18 14:21:49.472','mezmur','mezmur','hana','sister','+25123456789','alemu',1,NULL,0,NULL,'Super Administrator','SUPER_ADMIN','2026-11-18 14:27:59.563',NULL,NULL,NULL,'2026-11-18 14:21:49.472',NULL,'Sunday School','2026-11-18 14:27:59.577'),('ce8e90c2-2d9e-4594-8698-8ed7ac1ea94d','HMD-2026-0101','LONG_TERM','INTERMEDIATE','APPROVED','Meron Tesfaye','ማርያም ወልደ','FEMALE',16,NULL,'ወለተ ማርያም','+251911000101',NULL,'Grade 10 Student','$2b$12$PRfS097/LDeK3mmurgLWKOKPWNBW2AlftCJcp4UzTBTbNFRWsFIp6','ቀሲስ ዘካርያስ','ደብረ ዲዮስቆሮስ',NULL,'Addis Ababa','05','214',NULL,'2026-11-17 12:32:02.282','መዝሙር እና ኪነ-ጥበብ',NULL,'Almaz Haile','Mother','+251922000101','Haile Tesfaye',1,NULL,1,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-17 12:32:02.282','Grade 7','Sunday School','2026-11-17 12:32:02.282');
/*!40000 ALTER TABLE `member_registrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `mezmurs`
--

DROP TABLE IF EXISTS `mezmurs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `mezmurs` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `originalTitle` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `lyrics` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'General',
  `artistChoir` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `audioUrl` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `isPublished` tinyint(1) NOT NULL DEFAULT '0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `mezmurs_isPublished_category_idx` (`isPublished`,`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `mezmurs`
--

LOCK TABLES `mezmurs` WRITE;
/*!40000 ALTER TABLE `mezmurs` DISABLE KEYS */;
INSERT INTO `mezmurs` VALUES ('08b15b80-e01e-4404-89a5-c0848fc6366b','ሰላም ለኪ ማርያም (Hail Mary)','Selam Leki Mariam','ሰላም ለኪ ማርያም እግዚአብሔር ምስሌኪ።\nቡርክት አንቲ እምአንስት ወቡሩክ ፍሬ ከርሥኪ።\nተፈሥሒ ፍሥሕት ኦ ምልእተ ጸጋ፡\nእግዚአብሔር ምስሌኪ።\nጸልዪ ወስእሊ ምሕረተ ወሣህለ፡\nቅድመ መንበረ ጸጋሁ ለአምላክነ።','Mariam','St. Mary Choir','https://cdn.freesound.org/previews/612/612089_11861866-lq.mp3',1,'2026-11-17 12:32:01.786','2026-11-17 12:32:01.786'),('639c0558-99e6-45b3-b2bb-2cc144367405','መስቀል አብርሃ (The Cross Shone)','Meskel Abreha','መስቀል አብርሃ በከዋክብት አሠርገወ ሰማየ።\nሰማየ ፀሐየ ወርኃ አብርሃ።\nበመስቀሉ ደመነ ኲሉ ዓለም ተፈሥሐ።','Meskel','St. Stephen Choir','https://cdn.freesound.org/previews/612/612089_11861866-lq.mp3',1,'2026-11-17 12:32:01.782','2026-11-17 12:32:01.782'),('e090a384-9c20-4a86-a1dd-e130b91781be','ጾም ወጸሎት (Fasting and Prayer)','Tsom WeTselot','ጾም ትፌውስ ቍስለ ነፍስ።\nጸሎት ታቀርብ ኀበ እግዚአብሔር።\nበትዕግሥት ጸንተን በሃይማኖት ቆመን\nየአምላካችንን ቸርነት እናመሰግናለን።','Fasting','Youth Fellowship Ensemble','https://cdn.freesound.org/previews/612/612089_11861866-lq.mp3',1,'2026-11-17 12:32:01.790','2026-11-17 12:32:01.790'),('f1e39082-5625-4212-a1ff-97315e360754','አቡነ ዘበሰማያት (Our Father)','Abune Zebesemayat','አቡነ ዘበሰማያት፡ ይትቀደስ ስምከ።\nትምጻእ መንግሥትከ። ወይኩን ፈቃድከ\nበሰማይ ከመ በምድር።\nሲሳይነ ዘለለ ዕለትነ ሀበነ ዮም።\nኅድግ ለነ አበሳነ ወጌጋይነ፡\nከመ ንሕነኒ ንኅድግ ለዘአበሰ ለነ።\nኢታብአነ እግዚኦ ውስተ መንሱት፡\nአላ አድኅነነ ወባልሐነ እምኩሉ እኩይ።\nእስመ ዚአከ ይእቲ መንግሥት ኃይል ወስብሐት ለዓለመ ዓለም አሜን።','Praise','Debre Dioskoros Sunday School Choir','https://cdn.freesound.org/previews/612/612089_11861866-lq.mp3',1,'2026-11-17 12:32:01.776','2026-11-17 12:32:01.776');
/*!40000 ALTER TABLE `mezmurs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `refresh_tokens`
--

DROP TABLE IF EXISTS `refresh_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `refresh_tokens` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tokenHash` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `adminId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiresAt` datetime(3) NOT NULL,
  `revokedAt` datetime(3) DEFAULT NULL,
  `replacedByTokenHash` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `refresh_tokens_tokenHash_key` (`tokenHash`),
  KEY `refresh_tokens_adminId_idx` (`adminId`),
  CONSTRAINT `refresh_tokens_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `admins` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `refresh_tokens`
--

LOCK TABLES `refresh_tokens` WRITE;
/*!40000 ALTER TABLE `refresh_tokens` DISABLE KEYS */;
INSERT INTO `refresh_tokens` VALUES ('00bd853f-1135-4e25-98ed-3e11979b66ad','0849d900e81ca895314c43bd6a4a3ea1231d9d15f96770cb44e4e431bdb8fcdd','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-11-25 15:06:36.256','2026-12-14 13:26:34.578',NULL,'2026-11-18 15:06:36.258'),('0279bad8-d6e1-40d3-967a-7fc5a3f48043','d1d44b33a0dc0656acde11d0d9566a808ce30418b25fa793fef947aeb6393b78','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-21 13:25:30.857','2026-12-14 13:26:34.578',NULL,'2026-12-14 13:25:30.917'),('1e3976ad-fdf1-4cd8-8bfd-834ee73fc587','24cf4570a2c46fe2093010df54576107f258bd268d3afea151a756ee04d77830','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-21 13:25:30.712','2026-12-14 13:26:34.578','d1d44b33a0dc0656acde11d0d9566a808ce30418b25fa793fef947aeb6393b78','2026-12-14 13:25:30.715'),('2582f0ca-fef6-43a4-b07f-c9f96e379b7a','177db339b66910abb604fce9615067ecdc3e405950454fa33e4355805676ee50','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-08 17:11:04.672','2026-12-14 13:26:34.578',NULL,'2026-12-01 17:11:04.675'),('29fb9442-2149-4da1-8558-dcc8864bab4d','0fd75359394566ce1b5e3872bcf9e5c834d618215a8efcd0bbc7cffae4df63dc','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-11-24 14:12:28.636',NULL,NULL,'2026-11-17 14:12:28.637'),('35f1eeca-badf-420d-a716-a4ded6403dae','f2e8126db04c73a0964f4af86427b978585f254b40a81105531708f9fe8d8258','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-11-25 14:27:18.919','2026-12-14 13:26:34.578',NULL,'2026-11-18 14:27:18.920'),('372b4437-e38a-4f71-981a-569509d5f693','0038e244e45de7ddfb635e9afe11b5d9e275cd996c5668c1b12c00c9fb8111d3','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-06 11:09:02.403','2026-12-14 13:26:34.578',NULL,'2026-11-29 11:09:02.404'),('49ac86a4-9d7b-4501-967b-d529bb85edf5','230f6e2126e56f6ab80556ce628d51ba1d355b7090502038003d6996f1b4d1a9','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-12-21 13:25:43.774',NULL,NULL,'2026-12-14 13:25:43.776'),('52287a29-3019-40d5-b625-a45082eb7ecc','65398cbd96ed0dd0f6645935c8b5bdbfde2a831ff6de377f344ac1fadc6c547c','87a2fcc2-e681-4859-9730-dbf3e7a78531','2026-12-06 11:07:03.824',NULL,NULL,'2026-11-29 11:07:03.826'),('5abb1271-f0f6-4a89-991b-09a8dca8ffe3','ad657ff35fdf658668d9a73b7b67f42729d3fa1415d2bd38e7bcd0901ee0e976','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-17 13:18:08.687','2026-12-14 13:26:34.578',NULL,'2026-12-10 13:18:08.689'),('5f068f8b-345d-4716-a385-6bb9fa32aba8','4675ea9c8d1fd8aea08577193ea941a0bf2b2721e36dcdfa029c3f557f90ec04','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-21 13:31:54.348',NULL,NULL,'2026-12-14 13:31:54.350'),('69f20658-6cfc-47fb-8352-4323f6761d48','ec2409223620ec73a7d54016a4b20313c951fef25c42f639875155fadb4c4654','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-06 21:19:53.146','2026-12-14 13:26:34.578',NULL,'2026-11-29 21:19:53.148'),('6ab2114e-07bb-4064-9f0e-01150fe8ef51','9ac4e22854324ba1d46c5486366bff81fd5668249a0d05cf7b3ae4fc1c641e80','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-11-25 14:57:28.539','2026-12-14 13:26:34.578',NULL,'2026-11-18 14:57:28.541'),('6ef7003b-84cf-4d8b-9531-0bbef47c482e','647aea52c35cfdd9980598871e1a053bd6afdbd594bb9bd0a3b3fc17c40984e2','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-11-25 14:58:20.754','2026-12-14 13:26:34.578',NULL,'2026-11-18 14:58:20.756'),('6f47a84b-1e66-46f4-8b78-2f808f2a6065','0008230e85595e47f38732ac69ae08dc5356fbe41f3f2b0a2143f5fe6ce8e44e','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-06 12:09:14.821','2026-12-14 13:26:34.578',NULL,'2026-11-29 12:09:14.823'),('6f5130af-f3d3-4ad1-b128-67a605d051fd','5e2b2e07ec316f3f5a1cd28cfee59cd451d6ab7b71f05991ccf7750e7faff9b0','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-11-02 19:58:26.113',NULL,NULL,'2026-10-26 19:58:26.122'),('73d21eb4-5546-4d49-81b2-4780faf2e67d','58a1bafe70f4c2090a5198d351b2e8c1731dd860c25d69eea6f34b38f14daf00','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-12-21 13:26:40.405',NULL,NULL,'2026-12-14 13:26:40.407'),('7472b0ff-4983-48a2-85f2-338f4ff682f9','2af2471bc94ee1da95c148bbab59434c9879fd53d968bba276a67ed0c53f78a1','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-06 13:24:24.620','2026-12-14 13:26:34.578',NULL,'2026-11-29 13:24:24.622'),('7a297c6e-f976-46e6-9c9a-8b16fd82fc04','c1d767f59669e59a2d75a66346b7970a6112266b30d1debacf197b815994200e','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-06 12:35:57.596','2026-12-14 13:26:34.578',NULL,'2026-11-29 12:35:57.612'),('8f953f18-c5ff-433d-8159-7a8a509fc815','73a5dcad9e8c346aa3f0615c91589af73a63373df2f0090279389a1edb1f8912','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-11-25 14:10:53.563',NULL,NULL,'2026-11-18 14:10:53.565'),('96a3b67a-9bd2-45ea-90ec-9701edd24334','ae7bc486c2aa78d16338c7d4c452e00bb55f2d02d3a6d9b4a968acec1417980c','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-12-17 14:39:14.545',NULL,NULL,'2026-12-10 14:39:14.547'),('9982de2f-0941-4687-992d-8872f35fb544','6f09867bac14828ee9ae24a62add6ad4d46efb8ca3dd75a68e0449cc863c71b1','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-08 15:47:44.705','2026-12-14 13:26:34.578',NULL,'2026-12-01 15:47:44.708'),('99f7862c-b119-46d9-beac-d7e7a0770125','791c458278159f01966a64a0f895787053b0d3ec548d721731dfd49c229c29d1','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-17 13:05:35.959','2026-12-14 13:26:34.578',NULL,'2026-12-10 13:05:35.961'),('9c4188d2-4bc0-45f9-accf-6844ea26cc88','6cbcfc7487fd70f810e06e42ad9ac5b0e7ab43f9810c9de7bc623d2e1f8da273','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-06 12:17:53.855','2026-12-14 13:26:34.578',NULL,'2026-11-29 12:17:53.856'),('a2621438-cbab-469f-b01b-8e9d96fc2385','f8cf48af0bbb4d042094450fc3a062b3f8cd5a5e68d7285dfd33d73b4a202165','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-11-24 14:17:49.572',NULL,NULL,'2026-11-17 14:17:49.574'),('a5d822fe-4dd4-4195-af5b-0f3d19813132','9a7dbbb47e6f4b4c4b325ed4e05ee688c71d373e854d8d424cce7e428c782e71','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-21 13:26:33.780','2026-12-14 13:26:34.578',NULL,'2026-12-14 13:26:33.783'),('a65fa31c-ba8d-4c67-b013-91e22ddc976c','dbbcf7ae0eba688f4f959c6432c956e6cbfa73cc773655e8530105bb3eef63c0','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-12-06 11:07:03.169',NULL,NULL,'2026-11-29 11:07:03.171'),('a7bd1d5c-5da4-4bbd-833e-25e0e8ae3cce','fba75c8054541b91aa71d294750fe227228c6334b07f7f924c0be2af76c1e745','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-21 13:25:30.087','2026-12-14 13:26:34.578',NULL,'2026-12-14 13:25:30.089'),('a922b2e7-18b6-44e8-b405-2426b6bbb77e','d790783fcae3cfce6cf408d7c8e2f67e57c2610e68f5bc5119b80be0cd78be7c','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-06 11:07:02.575','2026-12-14 13:26:34.578',NULL,'2026-11-29 11:07:02.577'),('ab6480ec-be8c-46ba-9c9d-64d4f7037a1e','a10284ba2be53066adcba62d54bb18b6c883fe060e18af583e83dc9ff48c1d75','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-12-21 13:12:44.186',NULL,NULL,'2026-12-14 13:12:44.188'),('ad072cdb-ec9f-4769-add2-9442aca3a022','749d440c58f0bb59bae8dd9808b0d0b2ee08bf7baddb396949e4dd1375769f3c','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-06 13:08:32.476','2026-12-14 13:26:34.578',NULL,'2026-11-29 13:08:32.478'),('ae195a33-368d-4a10-a842-f4fabcc28eda','f2fd1a4841c417e6ed5782e9459d09cf8583b20ff900e8ab09cf92123b46477f','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-11-24 12:35:00.567',NULL,NULL,'2026-11-17 12:35:00.569'),('c5cd8324-53a9-4e4e-923a-0224292f1cac','3374a23c7b8b578ad50d28d6647da9ac3e3b1f9e8a89a6ecfb95d8c765cdbac6','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-17 12:56:34.297','2026-12-14 13:26:34.578',NULL,'2026-12-10 12:56:34.300'),('ca07330d-56cb-43fc-97df-0a998517d538','46ef356b145e22bb260c5bb527a6aafae4f383d1bcdddbb4c896068a3f66e286','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-21 13:26:34.282','2026-12-14 13:26:34.578','7896112fb72ce8356d6719610a16c45f733d91d8d14280c4235647770381f3f2','2026-12-14 13:26:34.285'),('cd99af6b-d40e-4af7-8f6e-a3903733b09b','0ed25c9b57a16f335c9462e338bd91c532f0cd20a4809b8711b1a9f001c032dc','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-11-25 15:09:42.238','2026-12-14 13:26:34.578',NULL,'2026-11-18 15:09:42.240'),('d3fa4765-428b-41dc-af7e-6dcadba2c3e6','7896112fb72ce8356d6719610a16c45f733d91d8d14280c4235647770381f3f2','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-12-21 13:26:34.426','2026-12-14 13:26:34.578',NULL,'2026-12-14 13:26:34.463'),('d95db033-c715-4b1b-932d-dc1e41e7c9e6','0998ad727bf3bc68e1c0f83bc6d4294fd309f442f0a784f2e4441deebbbd888d','87a2fcc2-e681-4859-9730-dbf3e7a78531','2026-11-25 14:10:55.032',NULL,NULL,'2026-11-18 14:10:55.034'),('dd008458-6714-4a09-b142-0ce005a8599b','7c5a84be5a5c6309b78dda0f02491871397dc7f35ef907338ac6daf54589566e','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-11-24 14:52:13.951',NULL,NULL,'2026-11-17 14:52:13.954'),('df9a1de6-48e5-420c-9a42-ce128cba3db9','d6a697633c1bdc6e6fe420c9c55cab7615ab211e488e6408ebb3ed94e0417b40','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-12-21 13:26:43.266',NULL,NULL,'2026-12-14 13:26:43.268'),('ea55c555-ce42-4afc-8fb9-266ccc8f01d2','47c64741098a767120ee943822575095193cd29d6800363fc669c3f4ce170da6','87a2fcc2-e681-4859-9730-dbf3e7a78531','2026-11-25 15:06:37.716',NULL,NULL,'2026-11-18 15:06:37.718'),('f39288e5-7e28-4c8e-85a2-eb49fa87b95a','ad0bed3d4f0a3e64234f2eb4fdb99e5a40718a2b0cfa9b35c1d67b4e3fb56e9e','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-12-21 13:25:36.918',NULL,NULL,'2026-12-14 13:25:36.920'),('f9a7b742-f460-4111-a799-88a95dd88dd8','c2c9bed485fc4cf9e5e06789a0029df550f2c1b4b847ca760fee6c28febb8c0b','9f49ea7a-23f5-46a9-8fee-ca317788e4bc','2026-11-24 11:53:59.394',NULL,NULL,'2026-11-17 11:53:59.395'),('ff95fe15-7dab-4f42-b75a-f8589500e1af','ed70178d3810c27295433c35becf526830657431367b7997b788b5812e18b253','b681c830-7b01-456e-9394-4a8eecb9caaa','2026-11-25 14:10:52.395','2026-12-14 13:26:34.578',NULL,'2026-11-18 14:10:52.397');
/*!40000 ALTER TABLE `refresh_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reports`
--

DROP TABLE IF EXISTS `reports`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `reports` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `summary` text COLLATE utf8mb4_unicode_ci,
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'General',
  `fileUrl` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reportDate` datetime(3) NOT NULL,
  `isPublished` tinyint(1) NOT NULL DEFAULT '0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `reports_isPublished_reportDate_idx` (`isPublished`,`reportDate`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reports`
--

LOCK TABLES `reports` WRITE;
/*!40000 ALTER TABLE `reports` DISABLE KEYS */;
INSERT INTO `reports` VALUES ('069919bb-1971-406f-96e6-72cd2b9f5854','Sunday School Education Department Annual Report','Comprehensive progress on student enrollment, curriculum completion, and youth ministries.','የትምህርት ክፍል የሥራ አፈጻጸም ሪፖርት።\nበሕፃናት፣ ማዕከላውያንና ወጣቶች ክፍሎች የተሰጡ ትምህርቶች፣ የተማሪዎች ውጤት እና የክረምት መርሐ ግብሮች ዝርዝር ሪፖርት።','Educational','#','2026-03-20 00:00:00.000',1,'2026-11-17 12:32:01.720','2026-11-17 12:32:01.720'),('844d8d9a-2309-41cf-8059-daf72fd3cebb','Clergy & Pastoral Ministry Performance Report','Administrative and pastoral summary detailing liturgical services and parish outreach.','የካህናትና አገልጋዮች የሥራ አፈጻጸም ዓመታዊ ሪፖርት።\nበዓመቱ የተከናወኑ የቅዳሴ፣ የትምህርተ ወንጌል፣ የምስጢራተ ቤተክርስቲያን አፈጻጸም እና የምእመናን አገልግሎት በዝርዝር ቀርቧል።','Administrative','#','2026-04-15 00:00:00.000',1,'2026-11-17 12:32:01.717','2026-11-17 12:32:01.717'),('ba34a233-66d2-49af-ad29-0d77c8c2d3f5','Parish Financial and Sanctuary Development Audit','Annual audited financial statement and sanctuary restoration funding breakdown.','የበጀትና የልማት ሂሳብ ኦዲት ሪፖርት።\nየምእመናን መዋጮ፣ ስጦታዎችና ለቤተ መቅደስ ማስዋቢያ የዋሉ ወጪዎች የተሟላ የሂሳብ መግለጫ።','Financial','#','2026-01-25 00:00:00.000',1,'2026-11-17 12:32:01.729','2026-11-17 12:32:01.729'),('e5acf121-aa2d-48aa-9d93-8eac799d53a8','Sacred Choir and Music Ministry Performance Report','Choir activities, hymn recordings, and feast-day liturgical participation summary.','የመዘምራን አገልግሎት አፈጻጸም ሪፖርት።\nበያሬዳዊ ዜማና በመንፈሳዊ መዝሙራት ዙሪያ የተከናወኑ ስልጠናዎችና የበዓላት አገልግሎት የተካተቱበት ሰነድ።','Ministry','#','2026-02-10 00:00:00.000',1,'2026-11-17 12:32:01.724','2026-11-17 12:32:01.724');
/*!40000 ALTER TABLE `reports` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `schedules`
--

DROP TABLE IF EXISTS `schedules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `schedules` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `activity` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `dayOfWeek` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `specificDate` datetime(3) DEFAULT NULL,
  `startTime` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `endTime` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `targetGroup` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `location` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `isPublished` tinyint(1) NOT NULL DEFAULT '0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `schedules_isPublished_idx` (`isPublished`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `schedules`
--

LOCK TABLES `schedules` WRITE;
/*!40000 ALTER TABLE `schedules` DISABLE KEYS */;
INSERT INTO `schedules` VALUES ('30253488-39cf-484b-968c-c2c56a6ed9b6','Morning Prayer','የጠዋት ጸሎት','Sunday',NULL,'8:00 AM','9:00 AM','All Faithful','Church Grounds, Addis Ababa',1,'2026-11-17 12:32:01.937','2026-11-17 12:32:01.937'),('3f4790b2-f212-42f1-a6eb-50c5723fac4b','Confession & Spiritual Guidance','ኑዛዜና መንፈሳዊ ምክር','Friday',NULL,'3:00 PM','6:00 PM','All Faithful','Pastoral Office',1,'2026-11-17 12:32:01.952','2026-11-17 12:32:01.952'),('66005ccf-ceb1-46f0-9622-d366377ffaca','Holy Liturgy (Divine Mass)','ቅዳሴ (ቅድስት ቁርባን)','Sunday',NULL,'9:00 AM','11:30 AM','All Faithful','Main Altar Sanctuary',1,'2026-11-17 12:32:01.941','2026-11-17 12:32:01.941'),('9017333a-05f5-4aec-beb3-1f3afd4777a3','Vespers (Evening Prayer)','ማህሌት (የምሽት ጸሎት)','Wednesday',NULL,'5:00 PM','6:30 PM','All Faithful','Chapel',1,'2026-11-17 12:32:01.946','2026-11-17 12:32:01.946'),('b6f80d2b-7bae-4620-a079-d87cc33b7bfe','Sacred Choir Rehearsal','የዝማሬ ልምምድ','Saturday',NULL,'3:00 PM','5:30 PM','Choir Members','Church Hall 3',1,'2026-11-17 12:32:01.957','2026-11-17 12:32:01.957'),('b86dddfa-a266-4ba2-b172-b17fe2949358','Youth Fellowship','የወጣቶች ኅብረት','Thursday',NULL,'3:00 PM','5:00 PM','Youth Division','Church Hall 2',1,'2026-11-17 12:32:01.949','2026-11-17 12:32:01.949'),('e3395528-2260-4428-a05c-bd616e6461da','Bible Study & Teaching','መጽሐፍ ቅዱስ ጥናትና ትምህርት','Tuesday',NULL,'3:00 PM','4:30 PM','Youth & Adults','Church Hall 1',1,'2026-11-17 12:32:01.944','2026-11-17 12:32:01.944');
/*!40000 ALTER TABLE `schedules` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student_notices`
--

DROP TABLE IF EXISTS `student_notices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `student_notices` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Academic',
  `priority` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NORMAL',
  `targetDivision` enum('CHILDREN','INTERMEDIATE','YOUTH') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `targetClass` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `targetMemberId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdById` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `isRead` tinyint(1) NOT NULL DEFAULT '0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `student_notices_targetDivision_targetClass_idx` (`targetDivision`,`targetClass`),
  KEY `student_notices_targetMemberId_idx` (`targetMemberId`),
  KEY `student_notices_createdById_fkey` (`createdById`),
  CONSTRAINT `student_notices_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `admins` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `student_notices_targetMemberId_fkey` FOREIGN KEY (`targetMemberId`) REFERENCES `member_registrations` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student_notices`
--

LOCK TABLES `student_notices` WRITE;
/*!40000 ALTER TABLE `student_notices` DISABLE KEYS */;
INSERT INTO `student_notices` VALUES ('1924a238-9c86-4256-b33c-e66f540711de','Welcome to the New Sunday School Term','Dear students, the new academic term has officially started. Please ensure you attend all scheduled sessions on time with your lesson notebook.','Academic','HIGH','INTERMEDIATE','Grade 7',NULL,'9f49ea7a-23f5-46a9-8fee-ca317788e4bc',0,'2026-11-17 12:32:02.442','2026-11-17 12:32:02.442'),('530c633f-3120-4d7b-bf5e-5fb7c438e078','Choir Rehearsal Time Adjustment','Choir practice on Saturday will begin at 3:00 PM in Church Hall 3. Please review the hymns assigned for the upcoming liturgy.','Event','NORMAL','INTERMEDIATE',NULL,NULL,'9f49ea7a-23f5-46a9-8fee-ca317788e4bc',0,'2026-11-17 12:32:02.451','2026-11-17 12:32:02.451'),('e2ffef02-e697-40c4-9c8d-504b044e70fc','Your Registration Has Been Approved','Congratulations! Your Sunday School member registration has been officially approved by the parish administration. Welcome to our spiritual family!','General','NORMAL',NULL,NULL,'ce8e90c2-2d9e-4594-8698-8ed7ac1ea94d','9f49ea7a-23f5-46a9-8fee-ca317788e4bc',0,'2026-11-17 12:32:02.458','2026-11-17 12:32:02.458');
/*!40000 ALTER TABLE `student_notices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `teachings`
--

DROP TABLE IF EXISTS `teachings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `teachings` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `author` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `category` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'General',
  `mediaUrl` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `isPublished` tinyint(1) NOT NULL DEFAULT '0',
  `publishedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `teachings_isPublished_publishedAt_idx` (`isPublished`,`publishedAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `teachings`
--

LOCK TABLES `teachings` WRITE;
/*!40000 ALTER TABLE `teachings` DISABLE KEYS */;
INSERT INTO `teachings` VALUES ('1113bdef-1194-46f9-8689-eae1f1a9f4c4','Spiritual Lessons from the Holy Scriptures','ለዕለታዊ መንፈሳዊ ሕይወት የሚረዱ መሠረታዊ የመጽሐፍ ቅዱስ ትምህርቶችና የሕይወት መመሪያዎች።\nቅዱሳት መጻሕፍት የእግዚአብሔርን ሕያው ቃል የያዙ የመዳናችን መመሪያዎች ናቸው። በጸሎትና በትህትና መመርመር የመንፈሳዊ ዕውቀት መጀመሪያ ነው።','Abune Yohannes','Scripture','https://www.youtube.com/watch?v=dQw4w9WgXcQ',1,'2026-11-05 12:32:01.796','2026-11-17 12:32:01.801','2026-11-17 12:32:01.801'),('30aa1d4f-7fff-43fc-9eb0-f4d1502bdb91','The Mystery of the Holy Trinity & Orthodox Dogma','ስለ ምሥጢረ ሥላሴ አንድነትና ሦስትነት እንዲሁም የኦርቶዶክስ ተዋሕዶ ሃይማኖት ዶግማ የተዘጋጀ ጥልቅ ትምህርት።\nእግዚአብሔር በስም፣ በአካል፣ በግብር ሦስት ሲሆን በባሕርይ፣ በህልውና፣ በመለኮት፣ በፈቃድ፣ በሥልጣን አንድ ነው። ይህ ትምህርት እያንዳንዱ ክርስቲያን የሃይማኖቱን መሠረት በሚገባ እንዲረዳ ያግዛል።','Abba Melke Sedek','Faith','https://www.youtube.com/watch?v=dQw4w9WgXcQ',1,'2026-11-12 12:32:01.796','2026-11-17 12:32:01.797','2026-11-17 12:32:01.797'),('66d84273-3098-4236-bada-1d99bd95c2f2','The Spiritual Discipline of Fasting & Prayer','የጾምና የጸሎት መንፈሳዊ ሥርዓት እንዲሁም ሰባቱ አጽዋማት ለነፍስ ድኅነት ያላቸው ፋይዳ።\nጾም ሥጋን ለነፍስ ማስገዛት ሲሆን በጸሎትና በምጽዋት ሲታጀብ ወደ እግዚአብሔር የሚያደርስ ኃያል መንፈሳዊ መሣሪያ ነው።','Teacher Samuel','Fasting','https://www.youtube.com/watch?v=dQw4w9WgXcQ',1,'2026-10-28 12:32:01.796','2026-11-17 12:32:01.804','2026-11-17 12:32:01.804');
/*!40000 ALTER TABLE `teachings` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-14  5:47:38
